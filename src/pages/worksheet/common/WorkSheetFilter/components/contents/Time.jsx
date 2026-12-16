import React, { Component } from 'react';
import PropTypes from 'prop-types';
import moment from 'moment';
import { TimePicker as AntTimePicker } from 'antd';
import TimePicker from 'src/components/newCustomFields/widgets/Time';
import { FILTER_CONDITION_TYPE } from '../../enum';
import _ from 'lodash';
import getDatePickerLocale from 'src/common/datePickerLocale';

export default class Date extends Component {
  static propTypes = {
    disabled: PropTypes.bool,
    onChange: PropTypes.func,
    value: PropTypes.string,
    dateRange: PropTypes.number,
    minValue: PropTypes.string,
    maxValue: PropTypes.string,
    type: PropTypes.number,
  };
  constructor(props) {
    super(props);
    this.state = {};
  }
  render() {
    const { control = {}, type, value, minValue, maxValue, onChange } = this.props;
    const lang = getCookie('i18n_langtag') || md.global.Config.DefaultLang;
    const unit = String(control.unit);
    const timeFormat = unit === '1' ? 'HH:mm' : 'HH:mm:ss';
    const returnTimeFormat = unit === '1' ? 'HH:mm:00' : 'HH:mm:ss';

    return (
      <div className="worksheetFilterDateCondition">
        {type === FILTER_CONDITION_TYPE.DATE_BETWEEN || type === FILTER_CONDITION_TYPE.DATE_NBETWEEN ? (
          <div className="dateRangeInputCon">
            <AntTimePicker.RangePicker
              format={timeFormat}
              locale={getDatePickerLocale(lang)}
              defaultValue={minValue && maxValue ? [moment(minValue, timeFormat), moment(maxValue, timeFormat)] : []}
              popupClassName="filterDateRangeInputPopup"
              onChange={moments => {
                if (!moments || !_.isArray(moments)) {
                  moments = [];
                }
                onChange({
                  minValue: moments[0] && moments[0].format(returnTimeFormat),
                  maxValue: moments[1] && moments[1].format(returnTimeFormat),
                });
              }}
            />
          </div>
        ) : (
          <div className="customDate dateInputCon">
            <TimePicker
              {...control}
              value={value && moment(value, timeFormat)}
              onChange={timeValue => {
                onChange({
                  dateRange: 18,
                  value: timeValue ? moment(timeValue, returnTimeFormat).format(returnTimeFormat) : undefined,
                });
              }}
              compProps={{
                placeholder: _l('请选择'),
              }}
            />
          </div>
        )}
      </div>
    );
  }
}
