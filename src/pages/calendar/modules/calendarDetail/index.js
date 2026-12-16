import ReactDom from 'react-dom';
import React, { Component } from 'react';
import CalendarDetail from './root';
import { getParamsFromUrl, getCalendarDetail } from './common';
import ErrorState from 'src/components/errorPage/errorState';
import DocumentTitle from 'react-document-title';
import { htmlDecodeReg, getAppFeaturesPath } from 'src/util';
import { Dialog, LoadDiv } from 'ming-ui'

export let Config = {};

class Container extends Component {
  constructor(props) {
    super(props);
    this.state = {
      isLoading: true,
      noAuth: false,
      data: null,
    };
  }
  dialogRef = React.createRef();

  componentWillMount() {
    this.fetchData(true);
  }

  componentWillReceiveProps(nextProps) {
    if (nextProps.calendarId !== this.props.calendarId || nextProps.recurTime !== this.props.recurTime) {
      this.fetchData(true, nextProps);
    }
  }

  componentDidMount() {
    const { exitCallback, saveCallback, deleteCallback } = Config;
    const { destroy } = this.props;
    const dialog = $('.calendarEdit')[0];

    if (dialog) {
      // dialogCenter func
      Config.dialogCenter = () => {};

      // 关闭回调统一走 destroy：unmount React 根 + 移除 body 上的容器，
      // 避免老 React 根残留干扰新弹窗。destroy 由 default export 创建并通过 props 传入。
      Config.exitCallback = function () {
        if (typeof destroy === 'function') destroy();
        if (typeof exitCallback === 'function') exitCallback();
      };

      Config.deleteCallback = function () {
        if (typeof destroy === 'function') destroy();
        if (typeof deleteCallback === 'function') deleteCallback();
      };

      Config.saveCallback = function () {
        if ($.isFunction(saveCallback)) saveCallback();
      };

      Config.cancelCallback = Config.closeDialog = function () {
        if (typeof destroy === 'function') destroy();
      };
    }
  }

  fetchData(isShowLoading, props) {
    const { calendarId, recurTime } = props || this.props;
    const dfd = $.Deferred();
    if (isShowLoading) {
      this.setState({
        isLoading: true,
        noAuth: false,
      });
    }
    getCalendarDetail(calendarId, recurTime).then(
      ({ data }) => {
        data.calendar.title = htmlDecodeReg(data.calendar.title);
        this.setState({
          isLoading: false,
          data,
        });
      },
      () => {
        this.setState({
          isLoading: false,
          noAuth: true,
        });
      },
    );
  }

  renderContent() {
    const { isLoading, data, noAuth } = this.state;

    // 加载中
    if (isLoading) {
      return <LoadDiv className="pTop30 pBottom30" />;
    }

    // 无权限
    if (noAuth) {
      return <ErrorState text={_l('您的权限不足或此日程已被删除，无法查看')} className="h100 pTop30 pBottom30" />;
    }

    return <CalendarDetail data={data} reFetchData={this.fetchData.bind(this)} />;
  }

  render() {
    const { data } = this.state;
    let title = _l('日程详情');
    if (data) {
      title = data.calendar.title;
    }
    if (Config.isDetailPage) {
      return <DocumentTitle title={title}>{this.renderContent()}</DocumentTitle>;
    } else {
      return (
        <Dialog
          visible
          dialogClasses='calendarEdit'
          width={570}
          showFooter={false}
          closable={false}
          overlayClosable={true}
          handleClose={() => {
            if (this.props.handleClose) this.props.handleClose();
            if (typeof this.props.destroy === 'function') this.props.destroy();
          }}
          ref={this.dialogRef}
          type="fixed"
        >
          {this.renderContent()}
        </Dialog>
      )
    }
  }
}

export default function(options) {
  const defaults = {
    container: '',
    isDetailPage: false,

    calendarId: '',
    recurTime: '',

    exitCallback: null,
    deleteCallback: null,
    saveCallback: null,
  };

  Config = Object.assign(Config, defaults, options);

  if (Config.isDetailPage && Config.container) {
    Config = Object.assign({}, Config, getParamsFromUrl());
    Config.exitCallback = Config.deleteCallback = function() {
      window.location.href = '/apps/calendar/home' + '?' + getAppFeaturesPath();
    };
  } else {
    const { saveCallback } = Config;
    Config.exitCallback = function() {
      // 日程首页的一些操作
      if (location.href.indexOf('/apps/calendar/home') !== -1) {
        $('.showActiveTitleMessage').remove();
        $('#calendar').fullCalendar('refetchEvents');
        if (window.localStorage.getItem === 'list' && $.isFunction(saveCallback)) {
          saveCallback();
        }
      } else if ($.isFunction(saveCallback)) {
        saveCallback();
      }
    };

    Config.deleteCallback = function() {
      // 日程首页的一些操作
      if (location.href.indexOf('/apps/calendar/home') !== -1) {
        $('.showActiveTitleMessage').remove();
        $('#calendar').fullCalendar('refetchEvents');
        if (window.localStorage.getItem === 'list' && $.isFunction(saveCallback)) {
          saveCallback();
        }
      } else if ($.isFunction(saveCallback)) {
        saveCallback();
      }
    };
  }

  const { isDetailPage, container, calendarId, recurTime, handleClose } = Config;

  // 弹窗模式下，原代码把 React 根渲染到 document.createElement('div') 创建的游离 div，
  // DialogBase 内部通过 React Portal 把可视部分挂到 document.body，但 React 根仍在游离节点。
  // 后续 dialog 关闭时只移除 .calendarEdit 的父元素（DialogBase 的 target），React 根没被
  // unmount，叠加多次 calendarEdit 调用会让老 React 根干扰新根，导致弹窗闪现/错位。
  // 这里把容器真实 append 到 body，并在 destroy 里 unmount React 根 + 移除容器，彻底清理。
  let renderContainer = container;
  if (!isDetailPage) {
    renderContainer = document.createElement('div');
    document.body.appendChild(renderContainer);
  }

  const destroy = () => {
    if (renderContainer && renderContainer.parentNode) {
      try {
        ReactDom.unmountComponentAtNode(renderContainer);
      } catch (err) {}
      renderContainer.parentNode.removeChild(renderContainer);
    }
  };

  ReactDom.render(
    <Container
      calendarId={calendarId}
      recurTime={recurTime}
      handleClose={handleClose}
      destroy={destroy}
    />,
    renderContainer,
  );
}
