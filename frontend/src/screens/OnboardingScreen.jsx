import { useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';
import { formatRupees } from '../utils/budget.js';

const STEPS = ['basics', 'preference', 'summary'];

export function OnboardingScreen() {
  const { dispatch } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('Rohan');
  const [budget, setBudget] = useState(4500);
  const [foodPref, setFoodPref] = useState('both');

  const dailyAllowance = Math.floor(budget / 30);

  const next = () => {
    if (step < STEPS.length - 1) setStep((s) => s + 1);
  };

  const finish = () => {
    dispatch({
      type: 'COMPLETE_ONBOARDING',
      payload: {
        name: name.trim() || 'Student',
        monthlyBudget: Number(budget),
        foodPref,
        startDate: new Date().toISOString(),
      },
    });
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: '#FFFFFF', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
    >
      {/* Top logo */}
      <div className="flex justify-center pt-14 pb-2">
        <span
          className="text-2xl font-black tracking-tight"
          style={{ color: '#1B1B1F', fontFamily: 'Plus Jakarta Sans, sans-serif' }}
        >
          Run<span style={{ color: '#FF5200' }}>way</span>
        </span>
      </div>

      {/* Progress pills */}
      <div className="flex justify-center gap-2 py-5" role="progressbar" aria-valuenow={step + 1} aria-valuemax={3}>
        {STEPS.map((_, i) => (
          <div
            key={i}
            className="h-2 rounded-full transition-all duration-300"
            style={{
              width: i === step ? 28 : 8,
              background: i <= step ? '#FF5200' : '#ECECF0',
            }}
          />
        ))}
      </div>

      <div className="flex-1 px-6 pb-10">

        {/* Step 0: Basics */}
        {step === 0 && (
          <div className="space-y-8 rw-fadeup">
            <div>
              <div className="text-6xl mb-4" aria-hidden="true">✈️</div>
              <h1 className="rw-h1" style={{ color: '#1B1B1F', fontSize: 'clamp(28px,6vw,36px)' }}>
                Your food<br />runway starts here
              </h1>
              <p className="text-sm mt-2" style={{ color: '#6B6B76' }}>
                Set your monthly food budget and we'll keep you flying through the month.
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="rw-label block mb-2" style={{ color: '#9B9B9B' }}>YOUR NAME</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="What do your friends call you?"
                  className="rw-input text-base"
                  style={{ borderRadius: 20, padding: '14px 20px' }}
                  aria-label="Your name"
                />
              </div>

              <div>
                <label className="rw-label block mb-2" style={{ color: '#9B9B9B' }}>MONTHLY FOOD BUDGET</label>
                <div className="relative">
                  <span
                    className="absolute left-5 top-1/2 -translate-y-1/2 font-black text-xl"
                    style={{ color: '#FF5200' }}
                    aria-hidden="true"
                  >₹</span>
                  <input
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    min={500}
                    max={20000}
                    className="rw-input text-2xl font-black"
                    style={{ paddingLeft: 44, borderRadius: 20, padding: '14px 20px 14px 44px' }}
                    aria-label="Monthly food budget in rupees"
                  />
                </div>
                <div className="flex gap-2 mt-2">
                  {[3000, 4500, 6000].map((v) => (
                    <button
                      key={v}
                      onClick={() => setBudget(v)}
                      className="flex-1 py-2.5 rounded-full text-sm font-bold transition-all"
                      style={{
                        background: budget === v ? '#FF5200' : 'white',
                        color: budget === v ? 'white' : '#6B6B76',
                        border: budget === v ? '2px solid #FF5200' : '2px solid #ECECF0',
                      }}
                      aria-pressed={budget === v}
                    >
                      ₹{(v / 1000).toFixed(1)}k
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              onClick={next}
              disabled={!name.trim() || budget < 500}
              className="rw-btn-brand w-full py-4 text-base"
              style={{ borderRadius: 24, opacity: (!name.trim() || budget < 500) ? 0.5 : 1 }}
            >
              Continue <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        )}

        {/* Step 1: Food preference */}
        {step === 1 && (
          <div className="space-y-8 rw-fadeup">
            <div>
              <div className="text-6xl mb-4" aria-hidden="true">🍽️</div>
              <h1 className="rw-h1" style={{ color: '#1B1B1F', fontSize: 'clamp(28px,6vw,36px)' }}>
                What do<br />you eat?
              </h1>
              <p className="text-sm mt-2" style={{ color: '#6B6B76' }}>
                We'll suggest meals that match your preference.
              </p>
            </div>

            <div className="space-y-3" role="radiogroup" aria-label="Food preference">
              {[
                { id: 'veg',    label: 'Vegetarian',      desc: 'No meat or eggs',     emoji: '🥗' },
                { id: 'nonveg', label: 'Non-vegetarian',  desc: 'Everything goes',     emoji: '🍗' },
                { id: 'both',   label: 'Both / Flexible', desc: 'Depends on the mood', emoji: '😋' },
              ].map(({ id, label, desc, emoji }) => (
                <button
                  key={id}
                  onClick={() => setFoodPref(id)}
                  className="w-full flex items-center gap-4 p-5 rounded-[24px] text-left transition-all"
                  style={{
                    border: foodPref === id ? '2px solid #FF5200' : '2px solid #ECECF0',
                    background: foodPref === id ? '#FFF1EA' : 'white',
                  }}
                  role="radio"
                  aria-checked={foodPref === id}
                >
                  <span className="text-3xl" aria-hidden="true">{emoji}</span>
                  <div className="flex-1">
                    <p className="font-black" style={{ color: '#1B1B1F' }}>{label}</p>
                    <p className="text-sm" style={{ color: '#9B9B9B' }}>{desc}</p>
                  </div>
                  {foodPref === id && (
                    <div
                      className="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: '#FF5200' }}
                      aria-hidden="true"
                    >
                      <div className="w-2.5 h-2.5 rounded-full bg-white" />
                    </div>
                  )}
                </button>
              ))}
            </div>

            <button
              onClick={next}
              className="rw-btn-brand w-full py-4 text-base"
              style={{ borderRadius: 24 }}
            >
              Continue <ChevronRight size={18} strokeWidth={2.5} />
            </button>
          </div>
        )}

        {/* Step 2: Summary */}
        {step === 2 && (
          <div className="space-y-8 rw-fadeup">
            <div>
              <div className="text-6xl mb-4" aria-hidden="true">🚀</div>
              <h1 className="rw-h1" style={{ color: '#1B1B1F', fontSize: 'clamp(28px,6vw,36px)' }}>
                Ready for<br />takeoff, {name}!
              </h1>
              <p className="text-sm mt-2" style={{ color: '#6B6B76' }}>Here's your Runway summary</p>
            </div>

            <div className="rw-card p-6 space-y-0">
              {[
                ['Monthly budget',  formatRupees(budget),      '#1B1B1F'],
                ['Daily allowance', formatRupees(dailyAllowance), '#FF5200'],
                ['Food preference', foodPref === 'both' ? '😋 Flexible' : foodPref === 'veg' ? '🥗 Veg' : '🍗 Non-veg', '#1B1B1F'],
              ].map(([label, value, color]) => (
                <div
                  key={label}
                  className="flex items-center justify-between py-3"
                  style={{ borderBottom: '1px solid #ECECF0' }}
                >
                  <span className="text-sm" style={{ color: '#9B9B9B' }}>{label}</span>
                  <span className="rw-money text-lg" style={{ color }}>{value}</span>
                </div>
              ))}
            </div>

            <div
              className="rounded-[20px] px-5 py-4"
              style={{ background: '#FFF1EA', border: '1px solid rgba(255,82,0,.20)' }}
            >
              <p className="text-sm font-semibold" style={{ color: '#7A2800' }}>
                💡 Spend {formatRupees(dailyAllowance)} or less each day and you'll make it to the end of the month!
              </p>
            </div>

            <button
              onClick={finish}
              className="rw-btn-brand w-full py-4 text-base"
              style={{ borderRadius: 24 }}
            >
              Start my Runway 🛫
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
