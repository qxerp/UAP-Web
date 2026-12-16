import React, { Component, Fragment } from 'react';
import _ from 'lodash';
import { LoadDiv, UpgradeIcon } from 'ming-ui';
import { getFeatureStatus, buriedUpgradeVersionDialog } from 'src/util';
import roleAjax from 'src/api/role';
import extensionsAjax from 'src/api/extensions';
import { navigateTo } from 'src/router/navigateTo';
import workwxImg from './images/workwx.png';
import dingIng from './images/ding.png';
import feishuImg from './images/feishu.png';
import suposImg from './images/supos.png';
import Workwx from './workwx';
import Ding from './ding';
import FeiShu from './feishu';
import Lark from './lark';
import Supos from './supos';
import Config from '../../config';
import './index.less';

const configs = [
  { type: 'lark', text: 'Lark', privatePermission: 'hideLark' },
  {
    type: 'workwx',
    src: workwxImg,
    text: _l('企业微信'),
    featureId: 19,
    projectIntergrationType: 3,
    privatePermission: 'hideWorkWeixin',
  },
  {
    type: 'ding',
    src: dingIng,
    text: _l('钉钉'),
    featureId: 10,
    projectIntergrationType: 1,
    privatePermission: 'hideDingding',
  },
  {
    type: 'feishu',
    src: feishuImg,
    text: _l('飞书'),
    featureId: 12,
    projectIntergrationType: 6,
    privatePermission: 'hideFeishu',
  },
];

export default class PlatformIntegration extends Component {
  constructor(props) {
    super(props);
    this.state = {
      loading: true,
      extensionIntegrations: [],
    };
    Config.setPageTitle(_l('第三方平台集成'));
  }

  componentDidMount() {
    const { projectId } = _.get(this.props, 'match.params') || {};

    this.loadExtensionManifest();

    roleAjax
      .getProjectPermissionsByUser({ projectId })
      .then(({ projectIntergrationType }) => {
        if (projectIntergrationType) {
          let currentIntegrationType = (
            _.find(configs, item => item.projectIntergrationType === projectIntergrationType) || {}
          ).type;
          this.setState({ [`${currentIntegrationType}Visible`]: true, loading: false });
        } else {
          this.setState({ loading: false });
        }
      })
      .fail(err => {
        this.setState({ loading: false });
      });
  }

  loadExtensionManifest = () => {
    extensionsAjax
      .manifest({})
      .then(res => {
        this.setState({ extensionIntegrations: _.get(res, 'integrations') || [] });
      })
      .fail(() => {
        this.setState({ extensionIntegrations: [] });
      });
  };

  getIntegrationConfigs = () => {
    const { extensionIntegrations } = this.state;
    return configs.concat(
      (extensionIntegrations || []).filter(item => item.enabled !== false).map(item => ({
        type: item.code,
        src: item.code === 'supos' ? suposImg : item.icon,
        text: item.name,
        featureId: item.featureId,
        projectIntergrationType: item.projectIntegrationType,
        privatePermission: item.privatePermission,
        route: item.route,
        extension: true,
      })),
    );
  };

  handleClick = ({ type, featureId, featureType, extension, route }) => {
    const { projectId } = _.get(this.props, 'match.params') || {};

    if (featureType === '2') {
      return buriedUpgradeVersionDialog(projectId, featureId, { dialogType: 'dialog' });
    }

    if (extension) {
      if (type === 'supos') {
        this.setState({ suposVisible: true });
        return;
      }
      if (route) {
        navigateTo(route.replace(':projectId', projectId).replace('{projectId}', projectId));
      }
      return;
    }

    this.setState({ [`${type}Visible`]: true });
  };

  handleShowIntegration = () => {
    const { projectId } = _.get(this.props, 'match.params') || {};
    const { workwxVisible, dingVisible, feishuVisible, suposVisible, larkVisible } = this.state;
    if (larkVisible) {
      return <Lark projectId={projectId} onClose={() => this.setState({ larkVisible: false })} />;
    } else if (workwxVisible) {
      return <Workwx projectId={projectId} onClose={() => this.setState({ workwxVisible: false })} />;
    } else if (dingVisible) {
      return <Ding projectId={projectId} onClose={() => this.setState({ dingVisible: false })} />;
    } else if (feishuVisible) {
      return <FeiShu projectId={projectId} onClose={() => this.setState({ feishuVisible: false })} />;
    } else if (suposVisible) {
      return <Supos projectId={projectId} onClose={() => this.setState({ suposVisible: false })} />;
    }
    return null;
  };

  render() {
    const { projectId } = _.get(this.props, 'match.params') || {};
    const { loading } = this.state;
    const integrationConfigs = this.getIntegrationConfigs();

    const showIntegration = _.some(integrationConfigs, ({ type }) => this.state[`${type}Visible`]);

    if (loading) {
      return <LoadDiv className="mTop30" />;
    }

    if (showIntegration) {
      return <Fragment>{this.handleShowIntegration()}</Fragment>;
    }

    return (
      <div className="orgManagementWrap">
        <div className="platformIntegrationWrap">
          <div className="mBottom16 Font22 bold TxtCenter">{_l('第三方平台')}</div>
          <div className="Gray_9e Font14 mBottom40 TxtCenter">{_l('从第三方同步通讯录，只能集成一个平台')}</div>
          {integrationConfigs.map(item => {
            const { src, text, featureId, privatePermission } = item;
            if (privatePermission && md.global.SysSettings[privatePermission]) return null;
            let featureType = featureId ? getFeatureStatus(projectId, featureId) : '1';
            if (!featureType) return null;

            return (
              <div
                key={item.type}
                className="integrationItem flexRow alignItemsCenter"
                onClick={() => this.handleClick({ featureType, ...item })}
              >
                {src ? <img src={src} /> : <span className="Font18 bold">{(text || '').slice(0, 1)}</span>}
                <div className="flex Font15 bold mLeft8">
                  {text}
                  {featureType === '2' && <UpgradeIcon />}
                </div>
                <div className="integrationTxt">{_l('集成')}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
}
