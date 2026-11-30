import { PageHeader, SectionHeading } from '../components/PageHeader';

export function AboutPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-5 text-lg leading-snug">
      <PageHeader kicker="Bass Base" section="About" title="About Bass Base" />
      <p className="mt-4">
        Bass Base is a practice app for bass players. It covers reading the bass clef, scales on the neck and
        ear training. Your progress is saved in this browser. If you sign in with Google, it is also saved to
        your account so you can continue on another device; only your lesson and practice progress is stored.
      </p>

      <div className="mt-8">
        <SectionHeading title="A note on notation" />
      </div>
      <p>
        Bass is written one octave higher than it sounds. The open E string sounds E1 (about 41 Hz) but is
        written as the E on the first ledger line below the bass staff. The app follows this standard
        everywhere.
      </p>

      <div className="mt-8">
        <SectionHeading title="Microphone" />
      </div>
      <p>
        When you choose to answer by playing your bass, the app listens through your microphone and works out
        the note on your device. Audio is never recorded or sent anywhere. The mic is ignored while the app
        itself is playing, and you can turn it off at any time.
      </p>
      <p>
        In rhythm drills it also times when each note starts. The metronome click is a high tone that the app
        filters out, so you can play along with it on speakers.
      </p>

      <div className="mt-8">
        <SectionHeading title="Credits" />
      </div>
      <ul className="flex list-disc flex-col gap-3 pl-5 marker:text-accent">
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
          (Bravura font, SIL Open Font License). Pitch detection with{' '}
          <a href="https://github.com/ianprime0509/pitchy" target="_blank" rel="noreferrer">
            pitchy
          </a>
          .
        </li>
        <li>
          Type set in Space Grotesk and JetBrains Mono (SIL Open Font License), bundled with{' '}
          <a href="https://fontsource.org/" target="_blank" rel="noreferrer">
            Fontsource
          </a>
          .
        </li>
      </ul>
    </div>
  );
}
