import { input } from './styles.js';
import { chooseTheme, THEMES, useTheme } from './theme.js';
import { t } from '../i18n.js';

export function ThemeSelect() {
  const theme = useTheme();

  return (
    <label className="flex items-center gap-2 px-3 text-sm text-muted">
      {t('theme.label')}
      <select
        className={`${input} py-1!`}
        value={theme}
        onChange={(event) => chooseTheme(event.target.value)}
      >
        {Object.entries(THEMES).map(([value, name]) => (
          <option key={value} value={value}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
