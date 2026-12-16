import React from 'react';
import PropTypes from 'prop-types';

const renderQuotations = quotations =>
  quotations.map(item => (
    <blockquote key={`${item.year}-${item.context}`}>
      <p>“{item.text}”</p>
      <cite>{item.year} · {item.context}</cite>
    </blockquote>
  ));

export default function QuotationTicker({ quotations }) {
  return (
    <div
      className="zhuRongjiMemorialQuotationViewport"
      data-testid="memorial-quotation-viewport"
      tabIndex="0"
      aria-label={_l('讲话摘录，自动向上滚动，聚焦或悬停可暂停')}
    >
      <div className="zhuRongjiMemorialQuotationTrack" data-testid="memorial-quotation-track">
        <div className="zhuRongjiMemorialQuotationGroup">{renderQuotations(quotations)}</div>
        <div className="zhuRongjiMemorialQuotationGroup" aria-hidden="true">
          {renderQuotations(quotations)}
        </div>
      </div>
    </div>
  );
}

QuotationTicker.propTypes = {
  quotations: PropTypes.arrayOf(
    PropTypes.shape({
      text: PropTypes.string.isRequired,
      context: PropTypes.string.isRequired,
      year: PropTypes.string.isRequired,
      sourceId: PropTypes.string.isRequired,
    }),
  ).isRequired,
};
