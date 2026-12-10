import { assert } from 'chai';
import { getBrowserWindow } from 'cbioportal-frontend-commons';
import { createBrowserHistory } from 'history';
import { syncHistoryWithStore } from 'mobx-react-router';
import { setServerConfig } from 'config/config';
import ExtendedRoutingStore from './ExtendedRouterStore';
import { trackDownload } from 'cbioportal-frontend-commons';
import { getGA4Instance, initializeMatomo, trackQuery } from './tracking';

describe('tracking', () => {
    afterEach(() => {
        delete getBrowserWindow().gtag;
    });

    it('does not throw when GA4 tracking was not initialized', () => {
        assert.doesNotThrow(() =>
            trackQuery(['study_es_0'], 'TP53', ['TP53'], false)
        );
    });

    it('sends events to gtag when GA4 tracking was initialized', () => {
        const calls: any[][] = [];
        getBrowserWindow().gtag = (...args: any[]) => calls.push(args);
        trackQuery(['study_es_0'], 'TP53', ['TP53'], false);
        assert.equal(calls.length, 1);
        assert.equal(calls[0][1], 'resultsViewQuery');
        assert.equal(getGA4Instance(), getBrowserWindow().gtag);
    });

    describe('matomo', () => {
        let received: any[][];
        let history: any;

        beforeAll(() => {
            jest.useFakeTimers();
            const store = new ExtendedRoutingStore();
            history = syncHistoryWithStore(createBrowserHistory(), store);
            getBrowserWindow().routingStore = store;
            setServerConfig({
                matomo_url: 'https://matomo.example.org/matomo',
                matomo_site_id: '6',
                user_full_name: 'Jane Doe',
            });
            initializeMatomo();

            // Stand in for matomo.js finishing loading: it replays the queued
            // commands and replaces window._paq with its own tracker proxy.
            received = [...getBrowserWindow()._paq];
            getBrowserWindow()._paq = {
                push: (command: any[]) => received.push(command),
            };
        });

        afterAll(() => {
            jest.useRealTimers();
            delete getBrowserWindow()._paq;
        });

        const assertReceived = (command: any[]) =>
            assert.isTrue(
                received.some(
                    c => JSON.stringify(c) === JSON.stringify(command)
                ),
                `expected Matomo to receive ${JSON.stringify(command)}`
            );

        const pageViewCount = () =>
            received.filter(c => c[0] === 'trackPageView').length;

        it('configures the tracker and tracks the first page view', () => {
            assertReceived(['setUserId', 'Jane Doe']);
            assertReceived([
                'setTrackerUrl',
                'https://matomo.example.org/matomo/matomo.php',
            ]);
            assertReceived(['setSiteId', '6']);
            assertReceived(['setCookiePath', '/']);
            assert.equal(pageViewCount(), 1);
        });

        it('tracks a page view for each in-app navigation after matomo.js loads', () => {
            for (const path of [
                '/datasets',
                '/study/summary?id=a',
                '/study/clinicalData?id=a',
            ]) {
                const before = pageViewCount();
                history.push(path);
                jest.advanceTimersByTime(1000);
                assert.equal(pageViewCount(), before + 1, path);
                assertReceived(['setCustomUrl', window.location.href]);
            }
        });

        it('does not track a page view for a hash-only change', () => {
            const before = pageViewCount();
            history.push(window.location.search + '#section');
            jest.advanceTimersByTime(1000);
            assert.equal(pageViewCount(), before);
        });

        it('logs downloads after matomo.js loads', () => {
            trackDownload('profile_latest.tar.gz');
            assertReceived([
                'trackEvent',
                'download',
                'profile_latest.tar.gz',
                window.location.pathname,
            ]);
        });
    });
});
