import { describe, expect, it } from 'vitest';

import {
  validateWxmlExpressionSource,
  WxmlExpressionError,
} from '../scripts/wxml-expression.mjs';

describe('WXML expression validation', () => {
  it.each(['wx:if="canPay"', "wx:elif='hasOrder'"])('rejects constant conditions like %s', attribute => {
    expect(() => validateWxmlExpressionSource(
      `<view>\n  <button ${attribute} /></view>`,
      { label: 'src/pages/payment/index.wxml' },
    )).toThrow(/src\/pages\/payment\/index\.wxml:2.*wx:/);
  });

  it('accepts bound conditions and ignores commented-out controls', () => {
    expect(() => validateWxmlExpressionSource(
      '<!-- <view wx:if="stale" /> --><text wx:if="{{x < 3}}" /><text wx:elif="{{ready}}" />',
    )).not.toThrow();
  });

  it('accepts native WXML logical operators', () => {
    expect(() => validateWxmlExpressionSource(
      '<view wx:if="{{ready && count > 0}}" />',
      { label: 'src/pages/tools/index.wxml' },
    )).not.toThrow();
  });

  it('rejects HTML entities before the source reaches WeChat compilation', () => {
    expect(() => validateWxmlExpressionSource(
      '<view>\n  <text wx:if="{{ready &amp;&amp; count > 0}}" />\n</view>',
      { label: 'src/pages/tools/index.wxml' },
    )).toThrow(new WxmlExpressionError(
      'src/pages/tools/index.wxml:2 的 WXML 表达式包含 HTML 实体 &amp;；表达式运算符必须直接书写。',
    ));
  });
});
