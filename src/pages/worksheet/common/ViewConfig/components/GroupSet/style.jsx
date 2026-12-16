import styled from 'styled-components';

export const Wrap = styled.div`
  .fieldItem {
    height: 36px;
    padding: 0 8px;
    border-radius: 4px;
    &:hover {
      background: #f5f5f5;
    }
    &.active {
      background: rgba(33, 150, 243, 0.08);
    }
  }
  .radio {
    width: 16px;
    height: 16px;
    border: 1px solid #bdbdbd;
    border-radius: 50%;
    margin-right: 8px;
    flex-shrink: 0;
    &.checked {
      border: 5px solid #2196f3;
    }
  }
  .openItem {
    height: 32px;
    line-height: 32px;
    padding: 0 14px;
    margin-right: 8px;
    border-radius: 4px;
    background: #f5f5f5;
    color: #757575;
    &.active {
      background: #fff;
      color: #333;
      box-shadow: 0 0 0 1px #e0e0e0;
    }
  }
  .noData {
    padding-top: 48px;
    text-align: center;
    h6 {
      font-size: 20px;
      margin: 0;
    }
    p {
      width: 80%;
      margin: 16px auto 0;
      line-height: 20px;
    }
    .addBtn {
      display: inline-block;
      margin-top: 24px;
      color: #fff;
      border-radius: 4px;
      padding: 8px 18px;
    }
  }
`;
