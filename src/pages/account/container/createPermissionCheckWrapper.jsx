import React, { useState, useEffect } from 'react';
import styled from 'styled-components';
import registerAjax from 'src/api/register';

const Abnormal = styled.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 450px;
  font-size: 15px;
  color: #555;
  > i {
    font-size: 66px;
    color: #f78c00;
  }
`;
export default function createPermissionCheckWrapper(Comp) {
  return function (props) {
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState();
    useEffect(() => {
      registerAjax.checkCreateCompany().then(able => {
        if (able) {
          setLoading(false);
        } else {
          setError(_l('专业版才允许创建多个组织，请升级到专业版后再创建。'));
          setLoading(false);
        }
      });
    }, []);
    if (loading) {
      return <span />;
    }
    if (error) {
      return (
        <Abnormal>
          <i className="icon-task-folder-message"></i>
          <div className="mTop10">{error}</div>
        </Abnormal>
      );
    }
    return <Comp {...props} />;
  };
}
