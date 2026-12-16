import React, { Component, Fragment } from 'react';
import PropTypes from 'prop-types';
import ajaxRequest from 'src/api/appManagement';
import processVersion from '../../../../api/processVersion';
import { Dialog, LoadDiv, Dropdown, Button } from 'ming-ui';
import '../SelectOtherPBCDialog/index.less';

export default class SelectOtherLoopDialog extends Component {
  static propTypes = {
    companyId: PropTypes.string,
    appId: PropTypes.string,
    onOk: PropTypes.func,
    onCancel: PropTypes.func,
  };

  static defaultProps = {
    companyId: '',
    appId: '',
    onOk: () => {},
    onCancel: () => {},
  };

  constructor(props) {
    super(props);

    this.state = {
      selectAppId: props.appId,
      selectLoopId: '',
      appList: null,
      list: [],
    };
  }

  componentDidMount() {
    this.getAppList();
    if (this.state.selectAppId) {
      this.getLoopList(this.state.selectAppId);
    }
  }

  getAppList() {
    const { companyId } = this.props;

    ajaxRequest.getManagerApps({ projectId: companyId }).then(result => {
      this.setState({
        appList: result.map(({ appId, appName }) => ({
          value: appId,
          text: appName,
        })),
      });
    });
  }

  getLoopList(appId) {
    const list = [];

    if (this.ajaxRequest) {
      this.ajaxRequest.abort();
    }

    this.ajaxRequest = processVersion.list({
      relationId: appId,
      processListType: 13,
    });

    this.ajaxRequest.then(result => {
      this.ajaxRequest = null;

      result.forEach(item => {
        item.processList.forEach(o => {
          list.push({ text: o.name, value: o.id, actionId: o.startActionId });
        });
      });

      this.setState({ list });
    });
  }

  onOk = () => {
    const { onCancel, onOk } = this.props;
    const { selectAppId, selectLoopId, appList, list } = this.state;
    const appName = (appList.find(item => item.value === selectAppId) || {}).text;
    const loop = list.find(item => item.value === selectLoopId) || {};

    onOk({
      appId: selectAppId,
      appName,
      selectLoopId,
      selectLoopName: loop.text,
      actionId: loop.actionId,
    });

    onCancel();
  };

  renderContent() {
    const { onCancel } = this.props;
    const { selectAppId, appList, list, selectLoopId } = this.state;

    return (
      <Fragment>
        <div className="formItem flexRow mTop10">
          <div className="label">{_l('应用')}</div>
          <div className="content">
            <Dropdown
              isAppendToBody
              border
              className="w100"
              placeholder={_l('请选择')}
              noData={_l('没有可选的应用')}
              value={selectAppId}
              data={appList}
              openSearch
              onChange={id => {
                this.setState({ selectAppId: id, selectLoopId: '', list: [] });
                this.getLoopList(id);
              }}
            />
          </div>
        </div>
        <div className="formItem flexRow mTop15">
          <div className="label">{_l('循环流程')}</div>
          <div className="content">
            <Dropdown
              isAppendToBody
              border
              className="w100"
              placeholder={_l('请选择')}
              noData={_l('没有可选的循环流程')}
              disabled={!selectAppId}
              value={selectLoopId}
              data={list}
              openSearch
              onChange={id => this.setState({ selectLoopId: id })}
            />
          </div>
        </div>
        <div className="btns TxtRight mTop20">
          <Button type="link" onClick={onCancel}>
            {_l('取消')}
          </Button>
          <Button disabled={!selectAppId || !selectLoopId} onClick={this.onOk}>
            {_l('确定')}
          </Button>
        </div>
      </Fragment>
    );
  }

  render() {
    const { appList } = this.state;

    return (
      <Dialog className="selectOtherPBCDialog" visible title={_l('使用已有循环流程')} footer={null} onCancel={this.props.onCancel}>
        {appList === null ? <LoadDiv /> : this.renderContent()}
      </Dialog>
    );
  }
}
