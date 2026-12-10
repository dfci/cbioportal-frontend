import { getStudyDownloadUrl } from 'shared/api/urls';
import * as React from 'react';
import { trackDownload } from 'cbioportal-frontend-commons';
import { trackEvent } from 'shared/lib/tracking';

export class StudyDataDownloadLink extends React.Component<
    { studyId: string; className?: string },
    {}
> {
    render() {
        const url = getStudyDownloadUrl(this.props.studyId);
        return (
            <a
                className="dataset-table-download-link"
                aria-label={`Download Study ${this.props.studyId}`}
                style={{ display: 'block' }}
                href={url}
                download
                onClick={() => {
                    trackEvent({
                        category: 'download',
                        action: 'study download',
                        label: this.props.studyId,
                    });
                    trackDownload(url.substring(url.lastIndexOf('/') + 1));
                }}
            >
                <i className="fa fa-download" />
            </a>
        );
    }
}
