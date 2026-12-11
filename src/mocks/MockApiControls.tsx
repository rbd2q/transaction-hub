import { useState } from 'react';
import { SCENARIOS, configureMockApi, readSettings, type ScenarioName } from './scenarios';
import { resetDatabase } from './store';
import styles from './MockApiControls.module.scss';

const LATENCY_OPTIONS = [
  { label: 'No delay', value: 0 },
  { label: 'Normal', value: 1 },
  { label: 'Three times slower', value: 3 },
];

/** Dev-only panel for the mock API. Not part of the product. */
export function MockApiControls() {
  const [settings, setSettings] = useState(readSettings);

  function configure(changes: Parameters<typeof configureMockApi>[0]) {
    configureMockApi(changes);
    setSettings(readSettings());
  }

  function resetData() {
    resetDatabase();
    configureMockApi({ scenario: 'default', latencyMultiplier: 1 });
    window.location.reload();
  }

  return (
    <details className={styles.panel}>
      <summary className={styles.summary}>Mock API: {SCENARIOS[settings.scenario].label}</summary>
      <div className={styles.content}>
        <label className={styles.field}>
          <span>Scenario</span>
          <select
            className={styles.select}
            value={settings.scenario}
            onChange={(event) => configure({ scenario: event.target.value as ScenarioName })}
          >
            {Object.entries(SCENARIOS).map(([name, { label }]) => (
              <option key={name} value={name}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <p className={styles.description}>{SCENARIOS[settings.scenario].description}</p>
        <label className={styles.field}>
          <span>Latency</span>
          <select
            className={styles.select}
            value={settings.latencyMultiplier}
            onChange={(event) => configure({ latencyMultiplier: Number(event.target.value) })}
          >
            {LATENCY_OPTIONS.map(({ label, value }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className={styles.actions}>
          <button type="button" className={styles.button} onClick={() => configure({})}>
            Restart scenario
          </button>
          <button type="button" className={styles.button} onClick={resetData}>
            Reset data
          </button>
        </div>
      </div>
    </details>
  );
}
