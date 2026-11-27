import { useState } from 'react';
import warning from '../assets/icons/warning.svg';
import { Button } from '../components/Button';
import { ScreenHeader } from '../components/ScreenHeader';

type SaveState = 'idle' | 'saving' | 'saved' | 'failed';

interface SeedPhraseScreenProps {
  words: string[];
  /** Выдать записку в инвентарь. Вернуть true при успехе. */
  onSaveNote: () => Promise<boolean>;
  onContinue: () => void;
}

/** 1.2 Сид-фраза — показывается один раз при создании кошелька */
export function SeedPhraseScreen({ words, onSaveNote, onContinue }: SeedPhraseScreenProps) {
  const [save, setSave] = useState<SaveState>('idle');
  const [confirming, setConfirming] = useState(false);

  const handleSave = async () => {
    if (save === 'saving' || save === 'saved') return;
    setSave('saving');
    try {
      setSave((await onSaveNote()) ? 'saved' : 'failed');
    } catch {
      setSave('failed');
    }
    setConfirming(false);
  };

  // Без записки — просим подтвердить, ведь фраза больше не будет показана
  const handleContinue = () => {
    if (save === 'saved' || confirming) onContinue();
    else setConfirming(true);
  };

  const saveLabel = {
    idle: 'Сохранить в записку',
    saving: 'Сохраняем…',
    saved: 'Записка в инвентаре',
    failed: 'Нет места в инвентаре — повторить',
  }[save];

  return (
    <div className="screen screen--padded">
      <div className="screen__body">
        <ScreenHeader
          title="Ваша сид-фраза"
          description="Запомните 6 слов по порядку или сохраните их запиской. Фраза больше не будет показана."
        />

        <div className="stack-12">
          <div className="word-board">
            {words.map((word, i) => (
              <div key={i} className="word-chip word-chip--static">
                <span className="word-chip__num">{i + 1}</span>
                <span>{word}</span>
              </div>
            ))}
          </div>

          <div className="notice notice--warning">
            <img src={warning} width={18} height={18} alt="" />
            <p>
              {confirming
                ? 'Вы не сохранили записку. Без неё войти можно только по памяти.'
                : 'Записка с фразой станет предметом в инвентаре. Её можно потерять, спрятать или найти при обыске.'}
            </p>
          </div>
        </div>
      </div>

      <div className="screen__footer">
        <Button
          variant="secondary"
          className={save === 'saved' ? 'btn--done' : save === 'failed' ? 'btn--failed' : ''}
          onClick={handleSave}
          disabled={save === 'saving' || save === 'saved'}
        >
          {saveLabel}
        </Button>
        <Button onClick={handleContinue}>{confirming ? 'Всё равно продолжить' : 'Продолжить'}</Button>
      </div>
    </div>
  );
}
