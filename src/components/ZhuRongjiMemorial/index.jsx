import React, { Component } from 'react';
import ReactDOM from 'react-dom';
import { ACHIEVEMENTS, BIOGRAPHY, QUOTATIONS, SOURCES } from './content';
import QuotationTicker from './QuotationTicker';
import { advanceSequence, createSequenceState } from './sequenceDetector';
import portrait from './images/zhu-rongji-memorial.jpg';
import './index.less';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

export default class ZhuRongjiMemorial extends Component {
  state = { visible: false, portraitFailed: false };
  sequenceState = createSequenceState();
  previousFocus = null;
  previousBodyOverflow = '';

  componentDidMount() {
    window.addEventListener('keydown', this.handleKeyDown, true);
  }

  componentWillUnmount() {
    window.removeEventListener('keydown', this.handleKeyDown, true);
    if (this.state.visible) document.body.style.overflow = this.previousBodyOverflow;
  }

  open = () => {
    if (this.state.visible) return;
    this.previousFocus = document.activeElement;
    this.previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    this.setState({ visible: true, portraitFailed: false }, () => this.closeButton && this.closeButton.focus());
  };

  close = () => {
    if (!this.state.visible) return;
    document.body.style.overflow = this.previousBodyOverflow;
    this.setState({ visible: false }, () => {
      if (this.previousFocus && typeof this.previousFocus.focus === 'function' && document.contains(this.previousFocus)) {
        this.previousFocus.focus();
      }
    });
  };

  handleKeyDown = event => {
    if (this.state.visible) {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === 'function') event.stopImmediatePropagation();
        this.close();
      } else if (event.key === 'Tab') {
        this.trapFocus(event);
      }
      return;
    }
    const result = advanceSequence(this.sequenceState, event);
    this.sequenceState = result.state;
    if (result.triggered) this.open();
  };

  trapFocus = event => {
    const focusable = this.dialog ? Array.from(this.dialog.querySelectorAll(FOCUSABLE_SELECTOR)) : [];
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!this.dialog.contains(document.activeElement)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    } else if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  handleOverlayMouseDown = event => {
    if (event.target === event.currentTarget) this.close();
  };

  render() {
    if (!this.state.visible) return null;
    return ReactDOM.createPortal(
      <div
        className="zhuRongjiMemorialOverlay"
        data-testid="memorial-overlay"
        onMouseDown={this.handleOverlayMouseDown}
      >
        <section
          className="zhuRongjiMemorial"
          role="dialog"
          aria-modal="true"
          aria-labelledby="zhuRongjiMemorialTitle"
          ref={node => (this.dialog = node)}
          onMouseDown={event => event.stopPropagation()}
        >
          <button
            type="button"
            className="zhuRongjiMemorialClose"
            data-testid="memorial-close"
            aria-label={_l('关闭纪念页面')}
            ref={node => (this.closeButton = node)}
            onClick={this.close}
          >
            ×
          </button>
          <div className="zhuRongjiMemorialBody" data-testid="memorial-scroll-body">
            <div className="zhuRongjiMemorialPortraitPanel">
              {this.state.portraitFailed ? (
                <div className="zhuRongjiMemorialPortraitFallback" data-testid="memorial-portrait-fallback">
                  {_l('朱镕基同志')}
                </div>
              ) : (
                <img src={portrait} alt={_l('朱镕基同志遗像')} onError={() => this.setState({ portraitFailed: true })} />
              )}
              <h1 id="zhuRongjiMemorialTitle">{_l('朱镕基同志')}</h1>
              <p>{_l('1928 年 10 月—2026 年 8 月 12 日')}</p>
              <span>{_l('朱镕基同志遗像，新华社发')}</span>
            </div>
            <div className="zhuRongjiMemorialContent">
              <header>
                <span>{_l('谨以此页 · 深切缅怀')}</span>
                <p>{BIOGRAPHY}</p>
              </header>
              <h2>{_l('改革与建设工作')}</h2>
              <div className="zhuRongjiMemorialAchievements">
                {ACHIEVEMENTS.map(item => (
                  <article key={item.title}>
                    <h3>{item.title}</h3>
                    <p>{item.detail}</p>
                  </article>
                ))}
              </div>
              <h2>{_l('讲话摘录')}</h2>
              <QuotationTicker quotations={QUOTATIONS} />
              <footer>
                <strong>{_l('资料来源')}</strong>
                {SOURCES.map(source => (
                  <a key={source.id} href={source.url} target="_blank" rel="noopener noreferrer">
                    {source.label}
                  </a>
                ))}
              </footer>
            </div>
          </div>
        </section>
      </div>,
      document.body,
    );
  }
}
