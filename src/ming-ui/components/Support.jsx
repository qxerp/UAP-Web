import PropTypes from 'prop-types';
import React, { Component } from 'react';
import cx from 'classnames';
import { Icon, Tooltip } from 'ming-ui';
import { isHelpHidden, resolveHelpUrl } from 'src/common/helpSettings';

export default class Support extends Component {
  static propTypes = {
    /**
     * 链接
     */
    href: PropTypes.string,
    /**
     * 文案
     */
    text: PropTypes.any,
    /**
     * 类型(1: 图标，2: 图标+文案， 3: 文案)
     */
    type: PropTypes.number,
    /**
     * 样式
     */
    className: PropTypes.string,
    style: PropTypes.object,
    title: PropTypes.string,
    children: PropTypes.node,
  };

  componentDidMount() {
    window.addEventListener('help-visibility-changed', this.refreshVisibility);
  }

  componentWillUnmount() {
    window.removeEventListener('help-visibility-changed', this.refreshVisibility);
  }

  refreshVisibility = () => this.forceUpdate();

  render() {
    const { href, text, type = 2, className, style, title, children } = this.props;

    if (isHelpHidden(md.global.SysSettings)) return null;
    const target = resolveHelpUrl(href, md.global.Config.HelpUrl);
    if (!target) return null;
    const openHelp = event => {
      event.preventDefault();
      event.stopPropagation();
      window.open(target, '_blank', 'noopener,noreferrer');
    };

    return (
      <span
        className={cx(
          'TxtMiddle pointer stopPropagation',
          type === 3 ? 'ThemeColor3 ThemeHoverColor2' : 'Gray_75 ThemeHoverColor3',
          className,
        )}
        style={Object.assign({}, { alignItems: 'center', display: 'inline-flex' }, style)}
        role="link"
        tabIndex={0}
        aria-label={title || (typeof text === 'string' ? text : _l('使用帮助'))}
        onClick={openHelp}
        onKeyDown={event => {
          if (event.key === 'Enter' || event.key === ' ') openHelp(event);
        }}
      >
        {children !== undefined && children !== null ? children : (
          <React.Fragment>
            {type < 3 && (
              <Tooltip disable={type > 1} popupPlacement="bottom" text={<span>{title || _l('使用帮助')}</span>}>
                <Icon icon="workflow_help" className="Font16" />
              </Tooltip>
            )}
            {type > 1 && <span className="mLeft5 Font13">{text}</span>}
          </React.Fragment>
        )}
      </span>
    );
  }
}
