export function AboutPage() {
  return (
    <div className="page prose">
      <h1>About Bass Base</h1>
      <p>
        Bass Base is a practice app for bass players. It covers reading the bass clef, scales on the neck and
        ear training. Your progress is saved in this browser only.
      </p>

      <h2>A note on notation</h2>
      <p>
        Bass is written one octave higher than it sounds. The open E string sounds E1 (about 41 Hz) but is
        written as the E on the first ledger line below the bass staff. The app follows this standard
        everywhere.
      </p>

      <h2>Credits</h2>
      <ul>
        <li>
          Electric bass samples by Karoryfer Samples, edited and distributed in{' '}
          <a href="https://github.com/nbrosowsky/tonejs-instruments" target="_blank" rel="noreferrer">
            tonejs-instruments
          </a>{' '}
          by Nicholaus P. Brosowsky, licensed under{' '}
          <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">
            CC BY 3.0
          </a>
          .
        </li>
        <li>
          Audio with{' '}
          <a href="https://tonejs.github.io/" target="_blank" rel="noreferrer">
            Tone.js
          </a>{' '}
          and notation with{' '}
          <a href="https://www.vexflow.com/" target="_blank" rel="noreferrer">
            VexFlow
          </a>{' '}
          (Bravura font, SIL Open Font License).
        </li>
      </ul>
    </div>
  );
}
