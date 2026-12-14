"use client";

const lessons = [
  [
    "Find your footing",
    "Walk a few steps with WASD.",
    "Drag the movement stick a few steps.",
    "Move with the left stick.",
  ],
  [
    "Cast a spell",
    "Aim at the practice knight and click to cast.",
    "Hold Cast to aim at the practice knight.",
    "Aim with the right stick and press RT.",
  ],
  [
    "Change elements",
    "Choose a different spell with 1, 2 or 3 and cast again.",
    "Tap Spell, then hold Cast again.",
    "Press X to change spells, then RT to cast.",
  ],
  [
    "Blink to safety",
    "Point toward open ground and press Space.",
    "Move and tap Blink to escape danger.",
    "Aim toward open ground and press A.",
  ],
  [
    "Ready for wave one",
    "Keep moving while you cast. Save Blink to escape enemy attacks.",
  ],
];

export function FieldLesson({
  step,
  touch,
  gamepad,
  finish,
}: {
  step: number;
  touch: boolean;
  gamepad: boolean;
  finish: () => void;
}) {
  const lesson = lessons[step];
  const complete = step === lessons.length - 1;
  return (
    <aside className="field-lesson" aria-label="Tutorial">
      <div role="status" aria-live="polite">
        <small>
          {complete ? "Training complete" : `Lesson ${step + 1} of 4`}
        </small>
        <b>{lesson[0]}</b>
        <p>{lesson[complete ? 1 : gamepad ? 3 : touch ? 2 : 1]}</p>
      </div>
      <button onClick={finish}>
        {complete ? "Start wave one" : "Skip tutorial"}
      </button>
    </aside>
  );
}
