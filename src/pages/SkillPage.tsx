import { Check } from 'lucide-react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SKILLS, lessonQuestionCount, lessonsFor, type Skill } from '../lessons/curriculum';
import { useProgress } from '../progress/useProgress';

export function SkillPage() {
  const { skill } = useParams();
  const { progress } = useProgress();
  const info = SKILLS.find((s) => s.id === skill);
  if (!info) return <Navigate to="/" replace />;

  const lessons = lessonsFor(info.id as Skill);
  const nextId = lessons.find((l) => !progress.lessons[l.id]?.completed)?.id;

  return (
    <div className="page" data-skill={info.id}>
      <h1>{info.name}</h1>
      <p className="lead">{info.tagline}</p>
      <ol className="lesson-list">
        {lessons.map((lesson, i) => {
          const record = progress.lessons[lesson.id];
          const status = record?.completed ? 'done' : lesson.id === nextId ? 'next' : 'todo';
          return (
            <li key={lesson.id} className={`lesson-item lesson-item--${status}`}>
              <Link to={`/lesson/${lesson.id}`} className="lesson-item__link">
                <span className="lesson-item__number" aria-hidden="true">
                  {record?.completed ? <Check size={24} strokeWidth={3} /> : i + 1}
                </span>
                <span className="lesson-item__body">
                  <span className="lesson-item__title">{lesson.title}</span>
                  <span className="lesson-item__summary">
                    {lesson.summary} · {lessonQuestionCount(lesson)} questions
                  </span>
                </span>
                <span className="lesson-item__status">
                  {record?.completed
                    ? `Best ${Math.round(record.bestScore * 100)}%`
                    : status === 'next'
                      ? 'Up next'
                      : record
                        ? `Best ${Math.round(record.bestScore * 100)}%`
                        : ''}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
