import React from 'react';
import styled from 'styled-components';
import { DatePicker } from 'antd';
import getDatePickerLocale from 'src/common/datePickerLocale';

const lang = getCookie('i18n_langtag') || md.global.Config.DefaultLang;

const Comp = styled(DatePicker.RangePicker)`
  border: none !important;
  width: 100%;
  box-shadow: none !important;
  outline: none !important;
  * {
    box-shadow: none !important;
    outline: none !important;
  }
`;

export default function MdAntDateRangePicker(props) {
  return (
    <Comp locale={getDatePickerLocale(lang)} {...props} />
  );
}
