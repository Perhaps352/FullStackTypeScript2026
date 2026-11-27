import { useEffect, useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router';
import { postsApi } from '../../api/endpoints';
import { ApiError, AuthError } from '../../api/errors';
import type { Post } from '../../types';
import './PostDetailPage.css';

// Näkymän tila yhtenä "discriminated union" -tyyppinä:
// komponentti on aina täsmälleen yhdessä näistä tiloista.
type PageState =
  | { status: 'loading' }
  | { status: 'error'; message: string; canRetry: boolean }
  | { status: 'success'; post: Post };

type LoadedState = Exclude<PageState, { status: 'loading' }>;

function isValidPostId(id: string | undefined): id is string {
  return id !== undefined && /^\d+$/.test(id);
}

function toErrorState(error: unknown): LoadedState {
  if (error instanceof ApiError && error.status === 404) {
    return { status: 'error', message: 'Post not found.', canRetry: false };
  }
  if (error instanceof AuthError) {
    return {
      status: 'error',
      message: 'Your session has expired. Please log in again.',
      canRetry: false,
    };
  }
  return {
    status: 'error',
    message: 'Could not load the post. Please try again.',
    canRetry: true,
  };
}

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  return new Date(iso).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function PostDetailPage() {
  // 1) Postauksen tunniste tulee URL:sta: /posts/:id -> { id: "1" }
  const { id } = useParams<{ id: string }>();
  const [reloadKey, setReloadKey] = useState(0);
  // Tallennetaan vastaus yhdessä sen pyynnön avaimen kanssa, jolle se kuuluu.
  const [result, setResult] = useState<{ key: string; value: LoadedState } | null>(null);

  const requestKey = `${id}:${reloadKey}`;
  // Lataustila johdetaan: jos nykyiselle pyynnölle ei ole vielä vastausta,
  // ollaan lataamassa. Näin id:n vaihtuminen tai "Try again" näyttää
  // latausilmoituksen ilman erillistä setState-kutsua.
  const state: PageState =
    result?.key === requestKey ? result.value : { status: 'loading' };

  useEffect(() => {
    if (!isValidPostId(id)) return;

    // Estetään vanhan pyynnön vastausta ylikirjoittamasta tilaa, jos id
    // vaihtuu tai komponentti poistuu ennen kuin vastaus saapuu
    // (myös StrictMode ajaa efektin kehitystilassa kahdesti).
    let ignore = false;

    // 2) API-client -> GET /api/v1/posts/:id
    postsApi
      .getById(id)
      .then((post) => {
        if (!ignore) setResult({ key: requestKey, value: { status: 'success', post } });
      })
      .catch((error: unknown) => {
        if (!ignore) setResult({ key: requestKey, value: toErrorState(error) });
      });

    return () => {
      ignore = true;
    };
  }, [id, requestKey]);

  if (!isValidPostId(id)) {
    return (
      <PageShell>
        <p className="post-detail__message post-detail__message--error">
          Invalid post id.
        </p>
      </PageShell>
    );
  }

  if (state.status === 'loading') {
    return (
      <PageShell>
        <p className="post-detail__message" role="status">
          Loading post...
        </p>
      </PageShell>
    );
  }

  if (state.status === 'error') {
    return (
      <PageShell>
        <div className="post-detail__message post-detail__message--error" role="alert">
          <p>{state.message}</p>
          {state.canRetry && (
            <button type="button" onClick={() => setReloadKey((k) => k + 1)}>
              Try again
            </button>
          )}
        </div>
      </PageShell>
    );
  }

  // 3) Onnistunut vastaus: renderöidään oikea data
  const { post } = state;
  const created = formatDate(post.createdAt);

  return (
    <PageShell>
      <article className="post-detail">
        <header className="post-detail__header">
          {post.published === false && (
            <span className="post-detail__badge">Draft</span>
          )}
          <h1 className="post-detail__title">{post.title}</h1>
          <p className="post-detail__meta">
            {post.author && <span>By {post.author.username}</span>}
            {created && <time dateTime={post.createdAt}>{created}</time>}
            {post.views !== undefined && <span>{post.views} views</span>}
          </p>
        </header>

        {post.summary && <p className="post-detail__summary">{post.summary}</p>}

        <div className="post-detail__content">
          {post.content ? post.content : <em>This post has no content.</em>}
        </div>
      </article>
    </PageShell>
  );
}

function PageShell({ children }: { children: ReactNode }) {
  return (
    <main className="post-detail-page">
      <Link to="/" className="post-detail__back">
        ← Back to posts
      </Link>
      {children}
    </main>
  );
}
