import { Link, Navigate, useParams } from 'react-router-dom';
import { SKILLS, lessonQuestionCount, lessonsFor, type Skill } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';
import { Arrow, PageHeader } from '../components/PageHeader';
import { label } from '../components/ui';

export function SkillPage() {
  const { skill } = useParams();
  const { progress } = useProgress();
  const info = SKILLS.find((s) => s.id === skill);
  if (!info) return <Navigate to="/" replace />;

  const lessons = lessonsFor(info.id as Skill);
  const nextId = lessons.find((l) => !progress.lessons[l.id]?.completed)?.id;

  const done = lessons.filter((l) => progress.lessons[l.id]?.completed).length;

  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        kicker={`${done} of ${lessons.length} lessons done`}
        section="Learn"
        title={info.name}
        lead={info.tagline}
      />
      <ol className="border-2 border-ink">
        {lessons.map((lesson, i) => {
          const record = progress.lessons[lesson.id];
          const status = record?.completed ? 'done' : lesson.id === nextId ? 'next' : 'todo';
          return (
            <li key={lesson.id} className="border-b-2 border-ink last:border-b-0">
              <Link
                to={`/lesson/${lesson.id}`}
                className="group flex items-center gap-4 p-3 transition-colors hover:bg-ink hover:text-paper sm:p-4"
              >
                <span
                  className={`grid size-11 flex-none place-items-center border-2 font-mono text-sm font-bold ${
                    status === 'next' ? 'border-accent bg-accent text-paper' : 'border-current'
                  } ${status === 'done' ? 'bg-ink text-paper group-hover:bg-paper group-hover:text-ink' : ''}`}
                  aria-hidden="true"
                >
                  {record?.completed ? '✓' : String(i + 1).padStart(2, '0')}
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="text-lg leading-tight font-bold tracking-tight uppercase sm:text-xl">
                    {lesson.title}
                  </span>
                  <span className="text-sm opacity-70">
                    {lesson.summary} · {lessonQuestionCount(lesson)} questions
                  </span>
                </span>
                <span
                  className={`${label} hidden flex-none font-bold sm:inline ${
                    status === 'next' ? '' : 'opacity-70'
                  }`}
                >
                  {record?.completed
                    ? `Best ${Math.round(record.bestScore * 100)}%`
                    : status === 'next'
                      ? 'Up next'
                      : record
                        ? `Best ${Math.round(record.bestScore * 100)}%`
                        : ''}
                </span>
                <Arrow />
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
