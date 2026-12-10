import { assert } from 'chai';
import { fileDownload, trackDownload } from './downloadTracking';

jest.mock('react-file-download', () => jest.fn());
const saveFile: jest.Mock = jest.requireMock('react-file-download');

describe('downloadTracking', () => {
    afterEach(() => {
        delete (window as any)._paq;
        saveFile.mockClear();
    });

    it('does nothing when Matomo is not set up', () => {
        assert.doesNotThrow(() => trackDownload('file.txt'));
        assert.isUndefined((window as any)._paq);
    });

    it('logs a download event with the current page', () => {
        const received: any[][] = [];
        (window as any)._paq = { push: (c: any[]) => received.push(c) };
        trackDownload('data access token');
        assert.deepEqual(received, [
            [
                'trackEvent',
                'download',
                'data access token',
                window.location.pathname,
            ],
        ]);
    });

    it('saves the file and logs it', () => {
        const received: any[][] = [];
        (window as any)._paq = { push: (c: any[]) => received.push(c) };
        fileDownload('a\tb', 'mutations.txt');
        assert.deepEqual(saveFile.mock.calls, [
            ['a\tb', 'mutations.txt', undefined],
        ]);
        assert.equal(received[0][2], 'mutations.txt');
    });
});
