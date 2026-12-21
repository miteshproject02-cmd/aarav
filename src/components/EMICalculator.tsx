import React, { useMemo, useState } from 'react';
import { Calculator } from 'lucide-react';
import { formatINR } from '../lib/format';

interface EMICalculatorProps {
  propertyPriceInr: number;
  city: string;
  editablePrice?: boolean;
}

const STATE_STAMP_DUTY: Record<string, { state: string; ratePct: number }> = {
  indore: { state: 'Madhya Pradesh', ratePct: 7.5 },
  bhopal: { state: 'Madhya Pradesh', ratePct: 7.5 },
  mumbai: { state: 'Maharashtra', ratePct: 6.0 },
  pune: { state: 'Maharashtra', ratePct: 6.0 },
  bengaluru: { state: 'Karnataka', ratePct: 5.6 },
  hyderabad: { state: 'Telangana', ratePct: 5.5 },
  chennai: { state: 'Tamil Nadu', ratePct: 7.0 },
  gurugram: { state: 'Haryana', ratePct: 7.0 },
  noida: { state: 'Uttar Pradesh', ratePct: 7.0 },
  'delhi ncr': { state: 'Delhi NCR', ratePct: 6.0 },
  ahmedabad: { state: 'Gujarat', ratePct: 4.9 },
  jaipur: { state: 'Rajasthan', ratePct: 6.0 },
};

export const EMICalculator: React.FC<EMICalculatorProps> = ({
  propertyPriceInr,
  city,
  editablePrice = false,
}) => {
  const initialPrice = propertyPriceInr > 0 ? propertyPriceInr : 15000000;
  const [customPrice, setCustomPrice] = useState(initialPrice);
  const [selectedCity, setSelectedCity] = useState(city || 'Indore');
  const basePrice = editablePrice ? customPrice : initialPrice;
  const activeCity = editablePrice ? selectedCity : city;
  const [downPaymentPct, setDownPaymentPct] = useState(20);
  const [interestRate, setInterestRate] = useState(8.6);
  const [tenureYears, setTenureYears] = useState(20);

  const stampInfo = STATE_STAMP_DUTY[activeCity.toLowerCase()] || { state: 'India Avg', ratePct: 6.0 };

  const calc = useMemo(() => {
    const downPayment = Math.round((basePrice * downPaymentPct) / 100);
    const principal = Math.max(0, basePrice - downPayment);
    const monthlyRate = interestRate / 12 / 100;
    const months = tenureYears * 12;

    let emi = 0;
    if (principal > 0 && monthlyRate > 0 && months > 0) {
      const factor = Math.pow(1 + monthlyRate, months);
      emi = Math.round((principal * monthlyRate * factor) / (factor - 1));
    }
    const totalPayable = emi * months;
    const totalInterest = Math.max(0, totalPayable - principal);
    const stampDuty = Math.round((basePrice * stampInfo.ratePct) / 100);
    const registrationFee = Math.round(basePrice * 0.01);

    return {
      downPayment,
      principal,
      emi,
      totalInterest,
      totalPayable,
      stampDuty,
      registrationFee,
    };
  }, [basePrice, downPaymentPct, interestRate, tenureYears, stampInfo.ratePct]);

  return (
    <section className="bg-white border border-[#E9E7E2] p-6 sm:p-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E9E7E2]">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-[#A6864C] inline-flex items-center gap-1.5">
            <Calculator className="w-3.5 h-3.5" />
            Home Loan & Acquisition Estimator
          </p>
          <h2 className="mt-1 font-serif text-2xl sm:text-3xl font-normal">
            EMI & Stamp Duty Calculator
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-[#5C5C5C]">
          {editablePrice && (
            <select
              value={selectedCity}
              onChange={(e) => setSelectedCity(e.target.value)}
              aria-label="Select city for stamp duty rate"
              className="px-2.5 py-1.5 bg-[#F8F6F1] border border-[#D8D5CE] text-xs font-sans text-[#171717]"
            >
              {Object.keys(STATE_STAMP_DUTY).map((key) => {
                const label = key.replace(/\b\w/g, (ch) => ch.toUpperCase());
                return (
                  <option key={key} value={label}>
                    {label} ({STATE_STAMP_DUTY[key].state})
                  </option>
                );
              })}
            </select>
          )}
          <span>
            Property Value: <strong className="text-[#171717]">{formatINR(basePrice)}</strong>
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Sliders */}
        <div className="md:col-span-6 space-y-5">
          {editablePrice && (
            <div>
              <div className="flex justify-between text-xs mb-1.5">
                <span className="text-[#525252]">Property Value</span>
                <span className="font-mono font-semibold tabular-nums">
                  {formatINR(customPrice)}
                </span>
              </div>
              <input
                type="range"
                min={2500000}
                max={250000000}
                step={500000}
                value={customPrice}
                onChange={(e) => setCustomPrice(Number(e.target.value))}
                className="w-full accent-[#C6A66B]"
              />
            </div>
          )}

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#525252]">Down Payment ({downPaymentPct}%)</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatINR(calc.downPayment)}
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={70}
              step={5}
              value={downPaymentPct}
              onChange={(e) => setDownPaymentPct(Number(e.target.value))}
              className="w-full accent-[#171717]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#525252]">Interest Rate (p.a.)</span>
              <span className="font-mono font-semibold tabular-nums">{interestRate.toFixed(2)}%</span>
            </div>
            <input
              type="range"
              min={7.5}
              max={12.0}
              step={0.1}
              value={interestRate}
              onChange={(e) => setInterestRate(Number(e.target.value))}
              className="w-full accent-[#171717]"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1.5">
              <span className="text-[#525252]">Loan Tenure</span>
              <span className="font-mono font-semibold tabular-nums">{tenureYears} Years</span>
            </div>
            <input
              type="range"
              min={5}
              max={30}
              step={1}
              value={tenureYears}
              onChange={(e) => setTenureYears(Number(e.target.value))}
              className="w-full accent-[#171717]"
            />
          </div>
        </div>

        {/* Calculated Output */}
        <div className="md:col-span-6 bg-[#F8F6F1] border border-[#E9E7E2] p-5 space-y-4">
          <div className="pb-3 border-b border-[#E9E7E2]">
            <p className="text-[11px] uppercase tracking-[0.16em] text-[#737373]">
              Estimated Monthly EMI
            </p>
            <p className="mt-1 font-serif text-3xl font-medium tabular-nums text-[#171717]">
              ₹{calc.emi.toLocaleString('en-IN')}{' '}
              <span className="text-xs font-sans text-[#5C5C5C]">/ month</span>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-[#737373]">Loan Principal</p>
              <p className="font-mono font-semibold mt-0.5 tabular-nums">{formatINR(calc.principal)}</p>
            </div>
            <div>
              <p className="text-[#737373]">Total Interest</p>
              <p className="font-mono font-semibold mt-0.5 tabular-nums">{formatINR(calc.totalInterest)}</p>
            </div>
            <div>
              <p className="text-[#737373]">
                Est. Stamp Duty ({stampInfo.state}, ~{stampInfo.ratePct}%)
              </p>
              <p className="font-mono font-semibold mt-0.5 tabular-nums">{formatINR(calc.stampDuty)}</p>
            </div>
            <div>
              <p className="text-[#737373]">Est. Registration (~1%)</p>
              <p className="font-mono font-semibold mt-0.5 tabular-nums">
                {formatINR(calc.registrationFee)}
              </p>
            </div>
          </div>

          <p className="text-[11px] text-[#737373] leading-relaxed pt-2 border-t border-[#E9E7E2]">
            Indicative calculation only. Actual bank sanction rates and state stamp duty rebates (e.g. women buyer concessions) vary by jurisdiction.
          </p>
        </div>
      </div>
    </section>
  );
};
