import React from 'react';
import { Icon, Dropdown } from 'ming-ui';
import styled from 'styled-components';
import cx from 'classnames';
import languageConfig from 'src/common/langConfig';

const Box = styled.div`
  .Dropdown--input {
    display: flex;
    align-items: center;
  }
  .iconCon {
    color: #9e9e9e;
  }
  .txt {
    color: #757575;
  }
  &:hover {
    .iconCon {
      color: #2196f3 !important;
    }
    .Dropdown--input {
      .txt,
      .icon-arrow-down-border {
        color: #2196f3 !important;
      }
    }
  }
`;

export default props => {
  const DATA = languageConfig.map(language => ({
    text: language.value,
    value: language.key,
    display: { 'zh-Hans': 'CN', 'zh-Hant': 'TC' }[language.key] || language.key.toUpperCase(),
  }));
  const currentValue = getCookie('i18n_langtag') || md.global.Config.DefaultLang;

  return (
    <Box className={cx('flexRow alignItemsCenter justifyContentCenter', props.className)}>
      <Icon icon="folder-public" className="Font12 iconCon" />
      <Dropdown
        data={DATA}
        value={currentValue}
        renderTitle={() => {
          return <span className="txt">{(DATA.find(o => o.value === currentValue) || {}).display}</span>;
        }}
        onChange={value => {
          setCookie('i18n_langtag', value);
          window.location.reload();
        }}
      />
    </Box>
  );
};
