import React, { Component, Fragment } from 'react';
import { Dropdown, Icon, RadioGroup } from 'ming-ui';
import styled from 'styled-components';
import cx from 'classnames';
import { DateTime } from 'ming-ui/components/NewDateTimePicker';
import { DATE_TYPE } from '../../enum';
import _ from 'lodash';
import moment from 'moment';

const LoopConfigWrapper = styled.div`
  .webhookBox {
    border: 1px solid #ddd;
    border-radius: 4px;
    box-sizing: border-box;
    overflow: hidden;
    .webhookHeader {
      background: #f2f2f2;
      height: 40px;
      line-height: 40px;
      padding: 0 16px;
    }
    .w40 {
      width: 40px;
    }
    .w70 {
      width: 70px;
    }
    .w120 {
      width: 120px;
    }
    .w180 {
      width: 180px;
    }
    .webhookList {
      li {
        min-height: 40px;
        align-items: center;
        padding: 0 16px;
        border-top: 1px solid #ddd;
        &:hover {
          background: #fafafa;
        }
        div {
          word-break: break-all;
        }
      }
    }
  }
  .webhookBtn {
    height: 32px;
    line-height: 32px;
    cursor: pointer;
    padding: 0 21px;
    border-radius: 3px;
    border: 1px solid #ddd;
    background: #f4f4f4;
    color: #757575;
    &.disabled {
      color: #bdbdbd;
      background: #f5f5f5;
      cursor: not-allowed;
    }
    &:not(.disabled):hover {
      background: #2196f3;
      color: #fff;
      border-color: #2196f3;
    }
  }
  .weekList {
    span {
      width: 36px;
      height: 36px;
      display: inline-block;
      text-align: center;
      line-height: 36px;
      box-sizing: border-box;
      border-width: 1px 1px 1px 0;
      border-style: solid;
      border-color: #ccc;
      cursor: pointer;
      &:first-child {
        border-left-width: 1px;
        border-top-left-radius: 3px;
        border-bottom-left-radius: 3px;
      }
      &:last-child {
        border-top-right-radius: 3px;
        border-bottom-right-radius: 3px;
      }
      &.ThemeBGColor3 {
        color: #fff;
      }
    }
  }
  .flowDropdown {
    min-width: 0;
    width: 100%;
    &.flowDropdownMoreSelect {
      .Dropdown--input {
        height: auto;
        min-height: 36px;
        padding: 2px 10px;
      }
    }
    &.flowDropdownBorder {
      .Dropdown--border {
        border-width: 2px;
        height: 40px;
      }
      .List {
        li {
          height: 36px;
          line-height: 36px;
        }
      }
    }
    &.flowDropdownHideArrow {
      .icon-arrow-down-border {
        display: none;
      }
    }
    &.flowDropdownNull {
      .dropdown-btn {
        span {
          color: #bdbdbd;
          font-size: 12px;
        }
      }
    }
    &.flowDropdownDate {
      .ming.Menu {
        padding: 5px;
        width: 276px;
        .MenuItem {
          width: 32px;
          height: 32px;
          line-height: 32px;
          text-align: center;
          display: inline-block;
          margin: 3px;
        }
        .Item-content {
          padding: 0;
        }
      }
    }
    .Dropdown--border {
      padding: 5px 10px;
      border-color: #ddd;
    }
    .value {
      display: inline-flex;
      align-items: center;
    }
    .ming.Menu {
      width: 100%;
      li {
        &:hover {
          .Item-content:not(.disabled) {
            span {
              color: #fff !important;
            }
            .flowDropdownGray {
              color: rgba(255, 255, 255, 0.6) !important;
            }
          }
        }

        .field {
          margin-right: 5px;
          color: #8f8f8f;
        }
      }
    }
    .dropdown-btn {
      border: 1px solid #ccc;
      border-radius: 4px;
      width: 100%;
      box-sizing: border-box;
      padding: 5px 30px 5px 10px;
      position: relative;
      text-align: left;
      .icon-arrow-down-border {
        position: absolute;
        right: 4px;
        top: 6px;
      }
    }
    .multi-dropdown-menu {
      width: 100%;
    }
    .icon-arrow-down-border {
      color: #9e9e9e;
    }
    .tagWrap {
      display: flex;
      flex-wrap: wrap;
      li {
        align-items: center;
        box-sizing: border-box;
        margin: 3px 6px 3px 0;
        border-radius: 3px;
        height: 24px;
        padding: 6px 5px 6px 10px;
        background-color: #f5f5f5;
        border: 1px solid #ddd;
        &.error {
          background-color: #fef3f2;
          border-color: #e8dbd9;
          color: #b53026;
        }
        .tag {
          margin-right: 5px;
          font-size: 13px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }
        .delTag {
          color: rgba(0, 0, 0, 0.3);
          &:hover {
            color: rgba(0, 0, 0, 0.5);
          }
        }
      }
    }
  }
  .actionControlBox {
    height: 34px;
    line-height: 34px;
    border-width: 1px;
    border-style: solid;
    border-radius: 4px;
    min-width: 100px;
    box-sizing: initial;
    &:not(:hover):not(:focus):not(.errorBorder):not(.actionClearBorder),
    &:not(.ThemeBorderColor3) {
      border-color: #ddd !important;
    }
    &.actionDisabled {
      background: #f5f5f5;
      border-color: #ddd !important;
    }
    &.actionCustomBox {
      position: relative;
      padding: 0 30px 0 10px;
      background: #f8f8f8;
    }
    &.actionCustomBoxError {
      background: #fff6ed;
    }
    &.actionControlUsers {
      height: auto;
      min-height: 34px;
      cursor: pointer;
      line-height: normal;
    }
    &.errorBorder {
      border-color: #f44336 !important;
    }
    &.actionClearBorder {
      border-color: #f5f5f5 !important;
    }
    &.actionControlBoxClear {
      position: relative;
      &:hover {
        .icon-cancel1 {
          display: block;
        }
      }
      .icon-cancel1 {
        display: none;
        cursor: pointer;
      }
    }
    .CityPicker-wrapper {
      .CityPicker-input-container {
        height: 34px;
        line-height: 34px;
        padding: 0 10px;
        display: block;
      }
      .CityPicker-input {
        border: none;
        width: 100%;
        padding: 0;
      }
    }
    .actionControlDel {
      position: absolute;
      font-size: 16px;
      right: 10px;
      top: 10px;
      cursor: pointer;
      &:not(:hover) {
        color: #9e9e9e !important;
      }
    }
    .mui-datetime-base,
    .mui-datetimerange-base {
      height: 34px;
      line-height: 34px;
      .mui-datetime-picker {
        display: block;
        height: 100%;
        padding: 0 10px;
      }
    }
    .tagWrap {
      display: flex;
      flex-wrap: wrap;
      li {
        align-items: center;
        box-sizing: border-box;
        margin: 3px 4px;
        border-radius: 26px;
        height: 28px;
        padding: 6px 12px 6px 10px;
        background-color: #f5f5f5;
        border: 1px solid #ddd;
        .tag {
          margin-right: 12px;
          font-size: 13px;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
          flex: 1;
        }
        .delTag {
          color: #bdbdbd;
          &:hover {
            color: #757575;
          }
        }
      }
    }
    .triggerConditionTime {
      height: 34px;
      vertical-align: top;
      width: 100%;
      padding: 4px 9px 4px;
    }
  }
`;

/**
 * 验证定时触发配置是否正确
 */
export const checkTimingTriggerConfig = (config) => {
  const errorText = {
    minute: _l('分钟'),
    hour: _l('小时'),
    day: _l('天'),
    week: _l('星期'),
    month: _l('月'),
  };
  const errorKeys = [];

  Object.keys(errorText).forEach(key => {
    const rule = config && config[key];
    const values = rule && Array.isArray(rule.values) ? rule.values : [];
    const isEmpty = value => value === undefined || value === null || value === '';
    if (!rule || ![0, 1, 2, 3, 4].includes(rule.type)) {
      errorKeys.push(key);
    } else if ((rule.type === 2 || rule.type === 4) && (isEmpty(values[0]) || isEmpty(values[1]))) {
      errorKeys.push(key);
    } else if (rule.type === 3 && isEmpty(values[0])) {
      errorKeys.push(key);
    }
  });

  if (errorKeys.length) {
    alert(_l('%0配置有误', errorKeys.map(obj => errorText[obj]).join('、')), 2);
  }

  return !errorKeys.length;
};

export default class LoopConfig extends Component {
  constructor(props) {
    super(props);
  }

  /**
   * 处理时间规则
   */
  disposeDateRule = (repeatType = this.props.data.repeatType) => {
    const { data, updateSource } = this.props;

    if (repeatType !== DATE_TYPE.CUSTOM) {
      const frequency = repeatType === DATE_TYPE.WORK ? DATE_TYPE.WEEK : repeatType;
      const weekDays =
        repeatType === DATE_TYPE.WORK
          ? [1, 2, 3, 4, 5]
          : repeatType === DATE_TYPE.WEEK
          ? [moment(data.executeTime).days()]
          : [];

      updateSource({ repeatType, frequency, interval: 1, weekDays, config: null });
    } else {
      this.initConfig({ repeatType });
    }
  };

  /**
   * 初始化config
   */
  initConfig = (patch = {}) => {
    const { data, updateSource } = this.props;

    updateSource({
      ...patch,
      config: {
        minute: {
          type: 3,
          values: [moment(data.executeTime).format('m')],
        },
        hour: {
          type: 3,
          values: [moment(data.executeTime).format('H')],
        },
        day: {
          type: 1,
          values: [],
        },
        week: {
          type: 0,
          values: [],
        },
        month: {
          type: 1,
          values: [],
        },
      },
    });
  };

  /**
   * 渲染内容
   */
  renderContent() {
    const { data, getExecuteTimes } = this.props;
    const executeTimes = data.executeTimes || [];

    if (!data.config) return null;

    return (
      <Fragment>
        {md.global.Config.IsLocal && this.renderMinute()}
        {this.renderMonth()}
        {this.renderDay()}
        {this.renderHour()}

        {getExecuteTimes && (
          <div
            className="mTop25 webhookBtn InlineBlock"
            onClick={() => {
              if (data.executeEndTime && moment(data.executeTime) >= moment(data.executeEndTime)) {
                alert(_l('结束执行时间不能小于开始执行时间'), 2);
                return;
              }

              if (data.executeEndTime && moment(data.executeEndTime) <= moment()) {
                alert(_l('结束执行时间不能晚于当前时间'), 2);
                return;
              }
              checkTimingTriggerConfig(data.config) &&
                getExecuteTimes({
                  executeTime: data.executeTime,
                  executeEndTime: data.executeEndTime,
                  config: data.config,
                });
            }}
          >
            {_l('生成初始七次的执行时间')}
          </div>
        )}

        {!!executeTimes.length && (
          <div className="mTop25 webhookBox">
            <div className="webhookHeader flexRow">
              <div className="bold w180 ellipsis">{_l('序号')}</div>
              <div className="bold mLeft15 flex ellipsis">{_l('日期时间')}</div>
            </div>
            <ul className="webhookList">
              {executeTimes.map((item, i) => {
                return (
                  <li className="flexRow" key={i}>
                    <div className="w180">{i + 1}</div>
                    <div className="mLeft15 flex">{item}</div>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </Fragment>
    );
  }

  /**
   * 渲染分钟
   */
  renderMinute() {
    const { data } = this.props;
    const list = [
      { text: _l('每分钟都触发'), value: 1 },
      { text: _l('按范围触发'), value: 2 },
      { text: _l('按固定值触发'), value: 3 },
      { text: _l('按一定增量触发'), value: 4 },
    ];

    return (
      <Fragment>
        <div className="Font13 mTop20">{_l('分钟')}</div>
        <Dropdown
          className="flowDropdown mTop10"
          data={list}
          value={data.config.minute.type}
          border
          onChange={type => this.updateConfigValue({ minute: { type, values: [] } })}
        />

        {this.renderRangeContent('minute')}
        {this.renderFixedContent('minute')}
        {this.renderIncrementContent('minute')}
      </Fragment>
    );
  }

  /**
   * 渲染小时
   */
  renderHour() {
    const { data } = this.props;
    const list = [
      { text: _l('每小时都触发'), value: 1 },
      { text: _l('按范围触发'), value: 2 },
      { text: _l('按固定值触发'), value: 3 },
      { text: _l('按一定增量触发'), value: 4 },
    ];

    return (
      <Fragment>
        <div className="Font13 mTop20">{_l('小时')}</div>
        <Dropdown
          className="flowDropdown mTop10"
          data={list}
          value={data.config.hour.type}
          border
          onChange={type => this.updateConfigValue({ hour: { type, values: [] } })}
        />

        {this.renderRangeContent('hour')}
        {this.renderFixedContent('hour')}
        {this.renderIncrementContent('hour')}
      </Fragment>
    );
  }

  /**
   * 渲染天
   */
  renderDay() {
    const { data } = this.props;
    const isDay = data.config.day.type !== 0;
    const list = [
      { text: _l('每天都触发'), value: 1 },
      { text: _l('按范围触发'), value: 2 },
      { text: _l('按固定值触发'), value: 3 },
      { text: _l('按一定增量触发'), value: 4 },
      { text: _l('每月的最后一天触发'), value: 5 },
    ];
    const days = [
      { text: moment.localeData()._weekdaysMin[0], value: '1' },
      { text: moment.localeData()._weekdaysMin[1], value: '2' },
      { text: moment.localeData()._weekdaysMin[2], value: '3' },
      { text: moment.localeData()._weekdaysMin[3], value: '4' },
      { text: moment.localeData()._weekdaysMin[4], value: '5' },
      { text: moment.localeData()._weekdaysMin[5], value: '6' },
      { text: moment.localeData()._weekdaysMin[6], value: '7' },
    ];

    return (
      <Fragment>
        <div className="Font13 mTop20">{_l('天/星期')}</div>
        <RadioGroup
          className="mTop5 Font12"
          data={[
            { text: _l('天'), value: 1, checked: isDay },
            { text: _l('星期'), value: 2, checked: !isDay },
          ]}
          onChange={value => {
            if (value === 1) {
              this.updateConfigValue({ day: { type: 1, values: [] }, week: { type: 0, values: [] } });
            } else {
              this.updateConfigValue({
                day: { type: 0, values: [] },
                week: {
                  type: 3,
                  values: [(moment(data.executeTime).day() + 1).toString()],
                },
              });
            }
          }}
        />

        {isDay ? (
          <Dropdown
            className="flowDropdown mTop10"
            data={list}
            value={data.config.day.type}
            border
            onChange={type => this.updateConfigValue({ day: { type, values: [] } })}
          />
        ) : (
          <div className="mTop10 weekList">
            {days.map((item, i) => {
              return (
                <span
                  key={i}
                  className={cx({ ThemeBGColor3: _.includes(data.config.week.values, item.value) })}
                  onClick={() => this.updateFixedConfig('week', item.value)}
                >
                  {item.text}
                </span>
              );
            })}
          </div>
        )}

        {this.renderRangeContent('day')}
        {this.renderFixedContent('day')}
        {this.renderIncrementContent('day')}
      </Fragment>
    );
  }

  /**
   * 渲染月
   */
  renderMonth() {
    const { data } = this.props;
    const list = [
      { text: _l('每月都触发'), value: 1 },
      { text: _l('按固定值触发'), value: 3 },
    ];

    return (
      <Fragment>
        <div className="Font13 mTop20">{_l('月')}</div>
        <Dropdown
          className="flowDropdown mTop10"
          data={list}
          value={data.config.month.type}
          border
          onChange={type => this.updateConfigValue({ month: { type, values: [] } })}
        />
        {this.renderFixedContent('month')}
      </Fragment>
    );
  }

  /**
   * 更新配置数据
   */
  updateConfigValue(obj) {
    const { data, updateSource } = this.props;

    updateSource({ config: Object.assign({}, { ...data.config }, { ...obj }) });
  }

  /**
   * 渲染范围内容
   */
  renderRangeContent(key) {
    const { data } = this.props;
    const KEYS_ENUM = {
      minute: {
        min: 0,
        max: 59,
      },
      hour: {
        min: 0,
        max: 23,
      },
      day: {
        min: 1,
        max: 31,
      },
    };

    if (data.config[key].type !== 2) return null;

    const start = data.config[key].values[0] || '';
    const end = data.config[key].values[1] || '';

    return (
      <div className="mTop10 flexRow alignItemsCenter">
        <input
          type="text"
          className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 flex"
          style={{ height: 36, textAlign: 'right', boxSizing: 'border-box' }}
          placeholder={_l('输入范围')}
          defaultValue={start}
          onKeyUp={evt => this.checkRangeNumber(evt)}
          onPaste={evt => this.checkRangeNumber(evt)}
          onBlur={evt => this.checkRangeNumber(evt, key, KEYS_ENUM[key].min, KEYS_ENUM[key].max, false)}
        />
        <span className="mLeft10 mRight10">~</span>
        <input
          type="text"
          className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 flex"
          style={{ height: 36, textAlign: 'right', boxSizing: 'border-box' }}
          placeholder={_l('输入范围')}
          defaultValue={end}
          onKeyUp={evt => this.checkRangeNumber(evt)}
          onPaste={evt => this.checkRangeNumber(evt)}
          onBlur={evt => this.checkRangeNumber(evt, key, KEYS_ENUM[key].min, KEYS_ENUM[key].max, true)}
        />
      </div>
    );
  }

  /**
   * 验证范围开始值、结束值
   */
  checkRangeNumber(evt, key, min, max, isEnd) {
    let num = evt.target.value.replace(/[^\d]/g, '');
    evt.target.value = num;

    if (key) {
      const { data } = this.props;
      let values = [].concat(data.config[key].values);

      num = num.replace(/^0*/, '');

      if (!num || parseInt(num) < parseInt(min)) {
        num = String(min);
        evt.target.value = num;
      }

      if (parseInt(num) > parseInt(max)) {
        num = String(max);
        evt.target.value = num;
      }

      // 开始 且 大于结束
      if (!isEnd && values[1] && parseInt(num) > parseInt(values[1])) {
        num = values[1];
        evt.target.value = num;
      }

      // 结束 且 小于开始
      if (isEnd && values[0] && parseInt(num) < parseInt(values[0])) {
        num = values[0];
        evt.target.value = num;
      }

      values[isEnd ? 1 : 0] = num;
      this.updateConfigValue({ [key]: Object.assign({}, { ...data.config[key] }, { values }) });
    }
  }

  /**
   * 渲染固定值
   */
  renderFixedContent(key) {
    const { data } = this.props;
    const values = data.config[key].values;
    const KEYS_ENUM = {
      minute: {
        suffix: _l('分钟'),
        min: 0,
        max: 59,
      },
      hour: {
        suffix: _l('时'),
        min: 0,
        max: 23,
      },
      day: {
        suffix: _l('日'),
        min: 1,
        max: 31,
      },
      month: {
        suffix: _l('月'),
        min: 1,
        max: 12,
      },
    };
    let list = [];

    if (data.config[key].type !== 3) return null;

    for (let i = KEYS_ENUM[key].min; i <= KEYS_ENUM[key].max; i++) {
      list.push({
        text: i.toString().padStart(2, '0'),
        value: i.toString(),
        disabled: _.includes(values, i.toString()),
      });
    }

    return (
      <Dropdown
        className={cx('flowDropdown mTop10 flowDropdownMoreSelect', { flowDropdownDate: key === 'day' })}
        selectClose={false}
        data={list}
        value={values.length || undefined}
        border
        placeholder={_l('请选择')}
        onChange={value => this.updateFixedConfig(key, value)}
        renderTitle={() =>
          !!values.length && (
            <ul className="tagWrap">
              {values.map(value => {
                return (
                  <li key={value} className="tagItem flexRow">
                    <span className="tag">{value + KEYS_ENUM[key].suffix}</span>
                    <span
                      className="delTag"
                      onClick={e => {
                        e.stopPropagation();
                        this.updateFixedConfig(key, value);
                      }}
                    >
                      <Icon icon="close" className="pointer" />
                    </span>
                  </li>
                );
              })}
            </ul>
          )
        }
      />
    );
  }

  /**
   * 更新固定值配置
   */
  updateFixedConfig(key, value) {
    const { data } = this.props;
    const values = [].concat(data.config[key].values);

    if (_.includes(values, value)) {
      _.remove(values, o => o === value);
    } else {
      values.push(value);
    }

    this.updateConfigValue({
      [key]: {
        type: 3,
        values,
      },
    });
  }

  /**
   * 渲染增量内容
   */
  renderIncrementContent(key) {
    const { data } = this.props;
    const KEYS_ENUM = {
      minute: {
        text1: _l('分开始，每隔'),
        text2: _l('分钟'),
        min: 0,
        max: 59,
      },
      hour: {
        text1: _l('时开始，每隔'),
        text2: _l('小时'),
        min: 0,
        max: 23,
      },
      day: {
        text1: _l('日开始，每隔'),
        text2: _l('日'),
        min: 1,
        max: 30,
      },
    };

    if (data.config[key].type !== 4) return null;

    const start = data.config[key].values[0] || '';
    const end = data.config[key].values[1] || '';

    return (
      <div className="mTop10 flexRow alignItemsCenter">
        {_l('从')}
        <input
          type="text"
          className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 mLeft15 flex"
          style={{ height: 36, textAlign: 'right', boxSizing: 'border-box' }}
          defaultValue={start}
          onKeyUp={evt => this.checkIncrementStartNumber(evt)}
          onPaste={evt => this.checkIncrementStartNumber(evt)}
          onBlur={evt => this.checkIncrementStartNumber(evt, key, KEYS_ENUM[key].min, KEYS_ENUM[key].max)}
        />
        <span className="mLeft10 mRight10">{KEYS_ENUM[key].text1}</span>
        <input
          type="text"
          className="ThemeBorderColor3 actionControlBox pTop0 pBottom0 pLeft10 pRight10 flex"
          style={{ height: 36, textAlign: 'right', boxSizing: 'border-box' }}
          defaultValue={end}
          onKeyUp={evt => this.checkIncrementNumber(evt)}
          onPaste={evt => this.checkIncrementNumber(evt)}
          onBlur={evt => this.checkIncrementNumber(evt, key)}
        />
        <span className="mLeft10">{KEYS_ENUM[key].text2}</span>
      </div>
    );
  }

  /**
   * 验证增量开始值
   */
  checkIncrementStartNumber(evt, key, min, max) {
    let num = evt.target.value.replace(/[^\d]/g, '');
    evt.target.value = num;

    if (key) {
      const { data } = this.props;
      let values = [].concat(data.config[key].values);

      num = num.replace(/^0*/, '');

      if (!num || parseInt(num) < parseInt(min)) {
        num = String(min);
        evt.target.value = num;
      }

      if (parseInt(num) > parseInt(max)) {
        num = String(max);
        evt.target.value = num;
      }

      values[0] = num;
      this.updateConfigValue({ [key]: Object.assign({}, { ...data.config[key] }, { values }) });
    }
  }

  /**
   * 验证增量值
   */
  checkIncrementNumber(evt, key) {
    let num = evt.target.value.replace(/[^\d]/g, '');
    evt.target.value = num;

    if (key) {
      const { data } = this.props;
      let values = [].concat(data.config[key].values);

      num = num.replace(/^0*/, '');
      if (!num) {
        num = '1';
        evt.target.value = num;
      }

      values[1] = num;
      this.updateConfigValue({ [key]: Object.assign({}, { ...data.config[key] }, { values }) });
    }
  }

  render() {
    const { data, updateSource } = this.props;
    const list = [
      { text: _l('每小时'), value: DATE_TYPE.HOUR },
      { text: _l('每天'), value: DATE_TYPE.DAY },
      { text: _l('工作日(星期一至星期五)'), value: DATE_TYPE.WORK },
      { text: `${_l('每周')}(${moment(data.executeTime).format('dddd')})`, value: DATE_TYPE.WEEK },
      { text: `${_l('每月')}(${moment(data.executeTime).format('Do')})`, value: DATE_TYPE.MONTH },
      { text: `${_l('每年')}(${moment(data.executeTime).format('MMMDo')})`, value: DATE_TYPE.YEAR },
      { text: _l('自定义'), value: DATE_TYPE.CUSTOM },
    ];

    return (
      <LoopConfigWrapper>
          <div className="Font13 bold">{_l('开始执行时间')}</div>
          <div className="actionControlBox ThemeBorderColor3 mTop10 Relative">
            <DateTime
              selectedValue={data.executeTime ? moment(data.executeTime) : ''}
              timePicker
              allowClear={false}
              timeMode="minute"
              onOk={e =>
                updateSource({ executeTime: e.format('YYYY-MM-DD HH:mm') }, () => {
                  if (data.frequency === DATE_TYPE.WEEK && data.weekDays.length === 1) {
                    updateSource({ weekDays: [e.days()] });
                  }

                  if (data.repeatType === DATE_TYPE.CUSTOM && !md.global.Config.IsLocal) {
                    this.updateConfigValue({ minute: { type: 3, values: [e.format('m')] } });
                  }
                })
              }
            >
              {data.executeTime ? moment(data.executeTime).format('YYYY-MM-DD HH:mm') : _l('请选择')}
            </DateTime>
            <i className="icon-hr_time Absolute Font16 Gray_9e" style={{ right: 10, top: 10 }} />
          </div>
          <div className="Font13 bold mTop20">{_l('结束执行时间')}</div>
          <div className="Font13 Gray_9e mTop5">{_l('当到达此时间点后，流程将会被自动关闭')}</div>
          <div className="actionControlBox ThemeBorderColor3 mTop10 Relative">
            <DateTime
              selectedValue={data.executeEndTime ? moment(data.executeEndTime) : ''}
              timePicker
              timeMode="minute"
              onOk={e => updateSource({ executeEndTime: e.format('YYYY-MM-DD HH:mm') })}
              onClear={() => updateSource({ executeEndTime: '' })}
            >
              {data.executeEndTime ? moment(data.executeEndTime).format('YYYY-MM-DD HH:mm') : _l('请选择')}
            </DateTime>
            <i className="icon-hr_time Absolute Font16 Gray_9e" style={{ right: 10, top: 10 }} />
          </div>
        {data.executeTime && (
          <Fragment>
            <div className="Font13 bold mTop20">{_l('循环')}</div>
            <Dropdown
              className="flowDropdown mTop10"
              data={list}
              value={data.repeatType}
              border
              onChange={this.disposeDateRule}
            />
          </Fragment>
        )}

        {data.repeatType !== DATE_TYPE.CUSTOM ? null : this.renderContent()}
      </LoopConfigWrapper>
    );
  }
}
