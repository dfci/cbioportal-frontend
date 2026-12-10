import saveFile from 'react-file-download';
import getBrowserWindow from './getBrowserWindow';

/**
 * Logs a download to Matomo as a "download" event, with what was downloaded as
 * the action and the current page as the name. Does nothing unless the portal
 * has set up Matomo tracking, which is what defines window._paq.
 */
export function trackDownload(what: string) {
    // matomo.js replaces window._paq once it loads, so look it up at every call
    const paq = getBrowserWindow()._paq;
    if (paq) {
        paq.push(['trackEvent', 'download', what, window.location.pathname]);
    }
}

/**
 * Saves data as a file in the browser, and logs the download to Matomo.
 * Accepts the same loosely-typed arguments as react-file-download, which has no
 * type declarations of its own: data goes into a Blob, which turns anything that
 * isn't binary into a string.
 */
export function fileDownload(
    data: unknown,
    filename: string | undefined,
    mime?: string
) {
    saveFile(data, filename, mime);
    trackDownload(filename || 'unnamed file');
}
