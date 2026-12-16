import React, { useEffect, useState } from 'react';
import ReactDom from 'react-dom';
import DocumentTitle from 'react-document-title';
import ShareCardMetadata from 'src/components/ShareCardMetadata';
import { LoadDiv } from 'ming-ui';
import preall from 'src/common/preall';
import sheetApi from 'src/api/worksheet';
import { clearRecordShareCredentials, setRecordShareCredentials } from 'src/util/recordShareCredentials';
import { ShareState, VerificationPass, SHARE_STATE } from 'worksheet/components/ShareState';
import RecordShare from './RecordShare';
import _ from 'lodash';

const Entry = props => {
  const [loading, setLoading] = useState(true);
  const [share, setShare] = useState({});
  let shareId;
  let printId;

  if (location.pathname.indexOf('public/print') >= 0) {
    const ids = location.pathname.match(/.*\/public\/print\/(.*)/)[1].split('&&');
    shareId = ids[0];
    printId = ids[1];
  } else {
    shareId = location.pathname.match(/.*\/public\/record\/(.*)/)[1];
  }

  useEffect(() => {
    clearRecordShareCredentials();
    const clientId = sessionStorage.getItem(shareId);
    window.clientId = clientId;
    getShareInfoByShareId({ clientId, printId }).catch(() => {
      setShare({ resultCode: 4 });
      setLoading(false);
    });
    return clearRecordShareCredentials;
  }, []);

  const getShareInfoByShareId = async data => {
    const result = await sheetApi.getShareInfoByShareId({ shareId, ...data });
    clearRecordShareCredentials();
    if (result.resultCode === 1) {
      if (!_.get(result, 'data.rowId')) {
        location.href = `/public/view/${shareId}`;
        return result;
      }
      localStorage.setItem('currentProjectId', result.data.projectId);
      preall(
        { type: 'function' },
        { allownotlogin: true, requestParams: { projectId: result.data.projectId } },
      );
      setRecordShareCredentials(shareId, data.password || '');
      const clientId = _.get(result, 'data.identity');
      const printClientId = _.get(result, 'data.clientId');
      window.clientId = printClientId;
      clientId && sessionStorage.setItem(shareId, clientId);
      if (printClientId) {
        !sessionStorage.getItem('clientId') && sessionStorage.setItem('clientId', printClientId);
      }
    }
    setShare(result);
    setLoading(false);
    return result;
  };

  if (loading) {
    return (
      <div className="w100 h100 flexColumn alignItemsCenter justifyContentCenter">
        <LoadDiv />
      </div>
    );
  }

  if ([14, 18, 19].includes(share.resultCode)) {
    return (
      <VerificationPass
        validatorPassPromise={(value, captchaResult) => {
          if (!value) return Promise.reject();
          return getShareInfoByShareId({ password: value, ...captchaResult }).then(result => {
            if (result.resultCode === 1) return result;
            return Promise.reject(SHARE_STATE[result.resultCode]);
          });
        }}
      />
    );
  }

  return share.resultCode === 1 ? (
    <React.Fragment>
      <ShareCardMetadata card={_.get(share, 'data.shareCard')} />
      {_.get(share, 'data.shareCard.title') && <DocumentTitle title={share.data.shareCard.title} />}
      <RecordShare data={share.data} />
    </React.Fragment>
  ) : <ShareState code={share.resultCode} />;
};

ReactDom.render(<Entry />, document.getElementById('app'));
