import React, { useState, useEffect, Fragment } from 'react';
import styled from 'styled-components';
import { LoadDiv, Dropdown } from 'ming-ui';
import processVersion from 'src/pages/workflow/api/processVersion';
import { getFeatureStatus } from 'src/util';
import { VersionProductType } from 'src/util/enum';
import { Tooltip } from 'antd';
import SvgIcon from 'src/components/SvgIcon';
import selectIntegrationApi from 'src/components/dialogSelectIntegrationApi';
import worksheetAjax from 'src/api/worksheet';
import { SettingItem } from '../../../styled';
import { getRgbaByColor } from 'src/pages/widgetConfig/util';
import { dealRequestControls } from '../../../util/data';
import { getAdvanceSetting, handleAdvancedSettingChange } from 'src/pages/widgetConfig/util/setting';
import SearchParams from './SearchParams';
import SearchMapping from './SearchMapping';
import _ from 'lodash';

const SearchMode = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 3px;
  border: 1px solid #e0e0e0;
  cursor: pointer;
  ${({ isDelete }) => (isDelete ? 'border: 1px solid #F51744;background: #FFF2F4;color: #F51744;' : '')}
  &:hover {
    border-color: #ccc;
  }
  .apiWrap {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
    .iconWrap {
      width: 38px;
      height: 38px;
      margin-right: 10px;
      flex-shrink: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 8px;
      position: relative;
      svg {
        vertical-align: middle !important;
      }
      img,
      .defaultIcon {
        position: absolute;
        width: 18px;
        height: 18px;
        border-radius: 50%;
        left: -6px;
        top: -4px;
      }
      img {
        border: 1px solid #fff;
      }
      .defaultIcon {
        background: #fff;
        color: #9e9e9e;
        font-size: 12px;
        text-align: center;
        line-height: 16px;
        border: 1px solid #efefef;
      }
    }
    .iconDesc {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
  }
`;

function BasicInfo(props) {
  const { data = {}, apiInfo = {}, onClick, globalSheetInfo = {}, fromOperationFlow } = props;
  return (
    <SearchMode onClick={onClick} isDelete={data.dataSource && _.isEmpty(apiInfo)}>
      {data.dataSource ? (
        <div className="apiWrap">
          {_.isEmpty(apiInfo) ? (
            _l('模版已删除')
          ) : (
            <Fragment>
              <div
                className="iconWrap"
                style={{ backgroundColor: getRgbaByColor(apiInfo.iconColor || '#757575', '0.08') }}
              >
                <SvgIcon url={apiInfo.iconName} fill={apiInfo.iconColor} size={28} />
                <Tooltip placement="bottom" title={apiInfo.linkName}>
                  {apiInfo.iconUrl ? (
                    <img src={apiInfo.iconUrl} />
                  ) : (
                    <div className="defaultIcon">
                      <i className="icon-connect" />
                    </div>
                  )}
                </Tooltip>
              </div>
              <div className="iconDesc">
                <span className="flexCenter">
                  <span className="Bold ellipsis">{apiInfo.name}</span>{' '}
                  <i
                    className="icon-launch Gray_9e mLeft5 ThemeHoverColor3 Hand"
                    onClick={e => {
                      e.stopPropagation();
                      window.open(`${window.subPath || ''}/${fromOperationFlow ? 'workflowedit' : 'integrationApi'}/${data.dataSource}`);
                    }}
                  />
                </span>
                {apiInfo.explain && (
                  <Tooltip placement="bottom" title={apiInfo.explain}>
                    <span className="Font12 Gray_a ellipsis">{apiInfo.explain}</span>
                  </Tooltip>
                )}
              </div>
            </Fragment>
          )}
        </div>
      ) : (
        <span className="Gray_9e">{_l('请选择')}</span>
      )}
      <i className="icon-arrow-down-border Font14 Gray_9e mLeft8" />
    </SearchMode>
  );
}

export default function ApiSearchConfig(props) {
  const { data = {}, globalSheetInfo = {}, onChange, fromOperationFlow, status: { saveIndex } = {} } = props;
  const [processList, setProcessList] = useState([]);
  const [apiError, setApiError] = useState('');
  const canUsePBC = getFeatureStatus(globalSheetInfo.projectId, VersionProductType.encapsulatingBusinessProcess) === '1';
  useEffect(() => {
    if (!fromOperationFlow || !canUsePBC || !globalSheetInfo.appId) return;
    let active = true;
    processVersion.list({ relationId: globalSheetInfo.appId, processListType: 10 }).then(groups => {
      if (active) setProcessList(_.flatMap(groups || [], group => group.processList || []).filter(item => item.enabled));
    });
    return () => { active = false; };
  }, [fromOperationFlow, canUsePBC, globalSheetInfo.appId]);
  const requestmap = getAdvanceSetting(data, 'requestmap') || [];
  const responsemap = getAdvanceSetting(data, 'responsemap') || [];
  const [loading, setLoading] = useState(false);
  const [apiInfo, setApiInfo] = useState({});
  const [requestControls, setRequestControls] = useState([]);
  const [responseControls, setResponseControls] = useState([]);
  const [originResponseControls, setOriginResponseControls] = useState([]);

  useEffect(() => {
    if (props.onApiReady) props.onApiReady(false);
    if (!data.dataSource) {
      setLoading(false);
      setRequestControls([]);
      setResponseControls([]);
      return;
    }
    let active = true;
    setLoading(true);
    setApiError('');
    // $.api returns a jQuery Deferred; normalize it before using native promise cleanup.
    Promise.resolve(worksheetAjax.getApiControlDetail({
      apiTemplateId: data.dataSource,
      ...(fromOperationFlow ? { actionType: '13', apkId: globalSheetInfo.appId } : {}),
    })).then(res => {
      if (!active) return;
      if (fromOperationFlow && (!res || res.enabled === false)) {
        setApiError((res || {}).message || _l('封装业务流程不可用'));
        setRequestControls([]);
        setResponseControls([]);
        return;
      }
      const { basicInfo = {}, requestControls = [], responseControls = [] } = res || {};
      setApiInfo(basicInfo);
      dealResult(requestControls, responseControls);
      setOriginResponseControls(responseControls);
      if (props.onApiReady) props.onApiReady(true);
    }).catch(() => {
      if (active) setApiError(_l('参数读取失败，请重新选择流程'));
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [data.dataSource, fromOperationFlow, globalSheetInfo.appId]);

  useEffect(() => {
    if (!data.dataSource) {
      setApiInfo({});
      setRequestControls([]);
      setResponseControls([]);
    }
  }, [data.controlId]);

  useEffect(() => {
    if (saveIndex > 0) {
      const { allControls = [], data = {} } = props;
      const curControl = _.find(allControls, i => i.controlId === data.controlId);
      curControl && onChange(curControl);
    }
  }, [saveIndex]);

  // 输入参数 | 输出参数
  const dealResult = (requestControls = [], responseControls = []) => {
    setRequestControls(dealRequestControls(requestControls, true));
    if (props.setControls) props.setControls(requestControls);
    setResponseControls(dealRequestControls(responseControls));

    // 过滤无效配置
    const filterRequestMap = requestmap.filter(item => _.find(requestControls, i => i.controlId === item.id));
    const newResponseMap = responsemap.filter(item => _.find(responseControls, i => i.controlId === item.id));

    // 初始化输入参数配置
    const dealControls = dealRequestControls(requestControls);
    const newMaps = dealControls.map(item => {
      return {
        type: item.type,
        id: item.controlId,
        defsource:
          _.get(
            _.find(filterRequestMap, i => i.id === item.controlId),
            'defsource',
          ) || '',
        pid: item.dataSource,
      };
    });

    const params = {
      requestmap: _.isEmpty(newMaps) ? '' : JSON.stringify(newMaps),
      responsemap: _.isEmpty(newResponseMap) ? '' : JSON.stringify(newResponseMap),
    };

    if (!_.isEmpty(params)) {
      onChange(handleAdvancedSettingChange(data, params));
    }
  };

  // 选择已集成的api
  const integrationApi = () => {
    selectIntegrationApi({
      projectId: globalSheetInfo.projectId,
      appId: globalSheetInfo.appId,
      onOk: id => {
        if (id && id !== data.dataSource) {
          onChange({
            ...handleAdvancedSettingChange(data, {
              requestmap: '',
              responsemap: '',
              itemsource: '',
              itemtitle: '',
              itemdesc: '',
            }),
            dataSource: id,
          });
        }
      },
    });
  };

  return (
    <Fragment>
      <SettingItem>
        <div className="settingItemTitle">{fromOperationFlow ? _l('调用封装业务流程') : _l('调用已集成API')}</div>
        {loading ? (
          <LoadDiv className="mTop20 flexCenter" size="small" />
        ) : (
          fromOperationFlow ? (
            canUsePBC ? <Dropdown
              className="w100"
              border
              value={data.dataSource}
              placeholder={_l('选择当前应用已发布的封装业务流程')}
              data={processList.map(item => ({ text: item.name, value: item.id }))}
              onChange={id => {
                if (id !== data.dataSource) onChange({ ...handleAdvancedSettingChange(data, { requestmap: '', responsemap: '' }), dataSource: id });
              }}
            /> : <div className="Gray_75">{_l('当前版本不支持封装业务流程')}</div>
          ) : (
            <BasicInfo data={data} apiInfo={apiInfo} onClick={integrationApi} globalSheetInfo={globalSheetInfo} />
          )
        )}
      </SettingItem>

      {apiError && <div className="Red mTop10">{apiError}</div>}

      {/**输入参数 */}

      {requestControls.length > 0 && (
        <SettingItem className="withSplitLine">
          <div className="settingItemTitle">{_l('输入参数')}</div>
          <SearchParams requestControls={requestControls} {...props} />
        </SettingItem>
      )}

      {/** 返回数据映射 */}
      <SearchMapping responseControls={responseControls} originResponseControls={originResponseControls} {...props} />
    </Fragment>
  );
}
