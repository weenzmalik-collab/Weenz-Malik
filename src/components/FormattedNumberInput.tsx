import React, { useEffect, useState } from 'react';
import {
  formatInputDecimal,
  formatInputInteger,
  parseIndonesianNumber,
} from '../lib/formatters';

interface FormattedNumberInputProps {
  value: number;
  onChange: (value: number) => void;
  placeholder?: string;
  allowDecimal?: boolean;
  maxDecimals?: number;
  max?: number;
  prefix?: string;
  suffix?: string;
  ariaLabel?: string;
  className?: string;
  inputClassName?: string;
  disabled?: boolean;
}

export const FormattedNumberInput: React.FC<FormattedNumberInputProps> = ({
  value,
  onChange,
  placeholder = '0',
  allowDecimal = false,
  maxDecimals = 2,
  max,
  prefix,
  suffix,
  ariaLabel,
  className = '',
  inputClassName = '',
  disabled = false,
}) => {
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState('');

  useEffect(() => {
    if (!focused) {
      setDraft(
        allowDecimal
          ? formatInputDecimal(value, maxDecimals)
          : formatInputInteger(value)
      );
    }
  }, [value, focused, allowDecimal, maxDecimals]);

  const handleFocus = () => {
    setFocused(true);
    if (value === 0) {
      setDraft('');
    } else if (allowDecimal) {
      setDraft(String(value).replace('.', ','));
    } else {
      setDraft(formatInputInteger(value));
    }
  };

  const handleBlur = () => {
    setFocused(false);
    let parsed = parseIndonesianNumber(draft);
    if (max !== undefined && parsed > max) parsed = max;
    onChange(parsed);
    setDraft(
      allowDecimal
        ? formatInputDecimal(parsed, maxDecimals)
        : formatInputInteger(parsed)
    );
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    if (allowDecimal) {
      const cleaned = raw.replace(/[^\d.,]/g, '');
      setDraft(cleaned);
      let parsed = parseIndonesianNumber(cleaned);
      if (max !== undefined && parsed > max) parsed = max;
      onChange(parsed);
    } else {
      const digitsOnly = raw.replace(/\D/g, '');
      if (!digitsOnly) {
        setDraft('');
        onChange(0);
        return;
      }
      let num = Number(digitsOnly);
      if (!Number.isFinite(num)) num = 0;
      if (max !== undefined && num > max) num = max;
      setDraft(formatInputInteger(num));
      onChange(num);
    }
  };

  return (
    <div
      className={`flex min-h-[46px] items-center rounded-xl bg-[#222222] border border-[#332C1E] px-3.5 transition-colors focus-within:border-[#D4AF37] ${disabled ? 'opacity-60' : ''} ${className}`}
    >
      {prefix && (
        <span className="mr-2 shrink-0 select-none text-sm font-medium text-[#A9A59B]">
          {prefix}
        </span>
      )}
      <input
        type="text"
        inputMode={allowDecimal ? 'decimal' : 'numeric'}
        value={draft}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onChange={handleChange}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        className={`w-full min-w-0 bg-transparent text-base font-semibold text-[#F5F5F0] placeholder:text-[#A9A59B]/50 focus:outline-none tabular-nums ${inputClassName}`}
      />
      {suffix && (
        <span className="ml-2 shrink-0 select-none text-sm font-medium text-[#A9A59B]">
          {suffix}
        </span>
      )}
    </div>
  );
};
