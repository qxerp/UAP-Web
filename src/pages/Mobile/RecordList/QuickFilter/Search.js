import React, { Fragment, Component } from 'react';
import { connect } from 'react-redux';
import * as actions from 'mobile/RecordList/redux/actions';
import { bindActionCreators } from 'redux';
import styled from 'styled-components';
import Trigger from 'rc-trigger';
import { Icon } from 'ming-ui';
import { validate, TextTypes } from 'src/pages/worksheet/common/Sheet/QuickFilter/Inputs';
import { conditionAdapter, formatQuickFilter } from 'mobile/RecordList/QuickFilter/Inputs';
import ScanQRCode from 'src/components/newCustomFields/components/ScanQRCode';
import ScanNFC from 'src/components/newCustomFields/components/ScanNFC';
import { isOpenPermit } from 'src/pages/FormSet/util.js';
import { permitList } from 'src/pages/FormSet/config.js';
import './index.less';
import _ from 'lodash';

const SearchRowsWrapper = styled.div`
  background-color: #fff;
  border-radius: 24px;
  padding: 7px 10px;
  .cuttingLine {
    height: 16px;
    width: 1px;
    margin: 0 12px 0 10px;
    background-color: #bdbdbd;
  }
  .mobileQuickFilterTrigger {
    max-width: 35%;
  }
  form {
    padding: 0 5px;
  }
`;

const Mask = styled.div`
  width: 100%;
  height: 100%;
  background: #00000030;
  position: fixed;
  top: 0;
  left: 0;
`;

const ScanQRWrapper = styled(ScanQRCode)`
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ScanNFCWrapper = styled(ScanNFC)`
  display: flex;
  align-items: center;
  justify-content: center;
  margin-left: 10px;
`;

class Search extends Component {
  constructor(props) {
    super(props);
    this.state = {
      visible: false,
      filterIndex: 0,
    }
  }
  componentWillUnmount() {
    this.props.updateFilters({ keyWords: '', quickFilterKeyWords: '' });
  }
  handleVisibleChange = () => {
    const { visible } = this.state;
    this.setState({
      visible: !visible,
    });
  }
  handleSearch = () => {
    const { filterIndex } = this.state;
    const { filters, textFilters, updateQuickFilter } = this.props;
    if (textFilters.length) {
      // 快速搜索
      const quickFilter = [textFilters[filterIndex]].map((filter, i) => ({
        ...filter,
        filterType: filter.filterType || 1,
        spliceType: filter.spliceType || 1,
        values: filters.quickFilterKeyWords.split(' ')
      })).filter(validate).map(conditionAdapter);
      updateQuickFilter(formatQuickFilter(quickFilter));
    } else {
      // 普通搜索
      this.props.changePageIndex(1);
    }
  }
  renderPopup() {
    const { filterIndex } = this.state;
    const { textFilters } = this.props;
    return (
      <Fragment>
        <Mask onClick={this.handleVisibleChange}></Mask>
        <div style={{ width: document.body.clientWidth }} className="pLeft10 pRight10">
          <div className="WhiteBG card pLeft15 pRight15 pTop10 pBottom10">
            {textFilters.map((item, index) => (
              <div
                key={item.control.controlId}
                style={{ color: index === filterIndex ? '#2196F3' : null }}
                className="pTop5 pBottom5 Font14 ellipsis"
                onClick={() => {
                  this.setState({
                    filterIndex: index,
                    visible: false
                  });
                }}
              >
                {item.control.controlName}
              </div>
            ))}
          </div>
        </div>
      </Fragment>
    );
  }
  render() {
    const { filterIndex } = this.state;
    const { updateFilters, updateQuickFilter, filters, sheetView, textFilters, sheetSwitchPermit } = this.props;
    const canScan = isOpenPermit(permitList.scanSwitch, sheetSwitchPermit);
    const canNFC = isOpenPermit(permitList.nfcSwitch, sheetSwitchPermit);


    const searchVlaue = textFilters.length ? filters.quickFilterKeyWords : filters.keyWords;
    return (
      <SearchRowsWrapper className="search flex flexRow valignWrapper">
        {!_.isEmpty(textFilters) && (
          <Trigger
            placement="bottom"
            action={['click']}
            popupClassName="moibleFilterPopup"
            popupVisible={this.state.visible}
            onPopupVisibleChange={this.handleVisibleChange}
            popup={this.renderPopup()}
            popupAlign={{
              points: ['tl', 'bl'],
              offset: [-20, 10],
            }}
          >
            <div className="flexRow valignWrapper mobileQuickFilterTrigger">
              <span className="Font14 mLeft5 mRight5 ellipsis">{textFilters[filterIndex] && textFilters[filterIndex].control.controlName}</span>
              <Icon className="Font12 Gray_75" icon="arrow-down" />
              <div className="cuttingLine"></div>
            </div>
          </Trigger>
        )}
        <div className="flexRow valignWrapper flex">
          <Icon icon="h5_search" className="Gray_9e Font17" />
          <form
            action="#"
            className="flex"
            onSubmit={(e) => {
              e.preventDefault();
            }}
          >
            <input
              type="search"
              className="pAll0 Border0 w100"
              placeholder={_l('搜索共%0条', sheetView.count)}
              value={searchVlaue}
              onChange={(e) => {
                const { value } = e.target;
                if (textFilters.length) {
                  updateFilters({ quickFilterKeyWords: value });
                } else {
                  updateFilters({ keyWords: value });
                  if (_.isEmpty(value)) {
                    this.handleSearch();
                  }
                }
              }}
              onKeyDown={event => {
                if (event.which === 13) {
                  this.handleSearch();
                }
              }}
            />
          </form>
          {searchVlaue && (
            <Icon
              className="Gray_bd"
              icon="workflow_cancel"
              onClick={() => {
                if (textFilters.length) {
                  updateFilters({ quickFilterKeyWords: '' });
                  updateQuickFilter([]);
                } else {
                  updateFilters({ keyWords: '' });
                  this.props.changePageIndex(1);
                }
              }}
            />
          )}
          {!searchVlaue && textFilters.length === 0 && canScan && (
            <ScanQRWrapper
                projectId={localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId}
                onScanQRCodeResult = {value => {
                  updateFilters({ keyWords: value });
                  this.props.changePageIndex(1);
                }}
            >
              <Icon icon="qr_code_19" className="Font20 Gray_75" />
            </ScanQRWrapper>
          )}
          {!searchVlaue && textFilters.length === 0 && canNFC && (
            <ScanNFCWrapper
                projectId={localStorage.getItem('currentProjectId') || (md.global.Account.projects[0] || {}).projectId}
                onScanNFCResult = {value => {
                  updateFilters({ keyWords: value });
                  this.props.changePageIndex(1);
                }}
            >
              <svg
                t="1727413427023"
                class="icon"
                viewBox="0 0 1024 1024"
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                p-id="4320"
                width="20"
                height="20"
              >
                <path
                  d="M465.7 369.4c10.8-5 23.5-3 32.2 5.1 26.9 36.3 42.4 79.8 44.4 125 1.7 46.2-8.1 92.1-28.6 133.5-14.1 19.7-28.3 19.7-39.1 12.5-10.8-7.3-176.3-133.5-185.2-137.1-8.9-3.6-12.5 5.1-3.6 53 8.9 49.3-5.6 62.8-18 64.8-12.2 1-49.7-8.9-51.6-108.9s25-115.9 37.5-115.9c23.4 0 201.6 159.9 213.7 158.5 10.9-1.6 16.1-69.5-4.6-123-23.7-57.9 3-67.8 3-67.8m286.3-99.5c74.5 153 74.5 331.8 0 484.8-9.9 10.7-25.7 13.7-38.8 7.2-23-10.9-15.1-39.1-15.1-39.1 31-65.3 47.2-136.6 47.4-208.8V512c-0.4-72.8-16.5-144.6-47.4-210.5 0 0-7.9-28.3 15.1-39.1 13.1-6.5 28.9-3.5 38.8 7.2M636 322.9c31.3 58 46.9 123.2 45.1 189.1 1.3 66.9-14.2 133-45.1 192.4-9.9 10.7-25.7 13.7-38.8 7.2-23-10.9-15.1-39.1-15.1-39.1s31.6-45.4 36.5-158.8V512C615.3 397.9 582 355.1 582 355.1s-7.9-28.6 15.1-39.1c13.1-6.5 28.9-3.7 38.9 6.9z"
                  p-id="4321"
                  fill="#757575"
                ></path>
                <path
                  d="M512 64c60.5 0 119.2 11.8 174.4 35.2 53.3 22.6 101.3 54.9 142.4 96 41.2 41.2 73.5 89.1 96 142.4C948.2 392.8 960 451.5 960 512s-11.8 119.2-35.2 174.4c-22.6 53.3-54.9 101.3-96 142.4-41.2 41.2-89.1 73.5-142.4 96C631.2 948.2 572.5 960 512 960s-119.2-11.8-174.4-35.2c-53.3-22.6-101.3-54.9-142.4-96-41.2-41.2-73.5-89.1-96-142.4C75.8 631.2 64 572.5 64 512s11.8-119.2 35.2-174.4c22.6-53.3 54.9-101.3 96-142.4s89.1-73.5 142.4-96C392.8 75.8 451.5 64 512 64m0-64C229.2 0 0 229.2 0 512s229.2 512 512 512 512-229.2 512-512S794.8 0 512 0z"
                  p-id="4322"
                  fill="#757575"
                ></path>
              </svg>
            </ScanNFCWrapper>
          )}
        </div>
      </SearchRowsWrapper>
    );
  }
}

export default connect(
  state => ({
    filters: state.mobile.filters,
    sheetView: state.mobile.sheetView,
    sheetSwitchPermit: state.mobile.sheetSwitchPermit,
  }),
  dispatch =>
    bindActionCreators(
      _.pick(actions, ['updateFilters', 'resetSheetView', 'changePageIndex', 'updateQuickFilter']),
      dispatch,
  ),
)(Search);
