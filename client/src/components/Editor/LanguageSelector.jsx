import React from 'react';
import { useRoom } from '../../hooks/useRoom';
import { LANGUAGES, RUNNABLE_LANGUAGES } from '../../utils/constants';

const LanguageSelector = () => {
  const { language, changeLanguage } = useRoom();

  return (
    <select
      className="language"
      value={language}
      onChange={(e) => changeLanguage(e.target.value)}
      aria-label="Room language (changes it for everyone)"
      title="Room language (changes it for everyone)"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang.id} value={lang.id}>
          {RUNNABLE_LANGUAGES.has(lang.id) ? lang.name : `${lang.name} (edit only)`}
        </option>
      ))}
    </select>
  );
};

export default LanguageSelector;
