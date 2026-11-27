// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { postsApi } from '../../api/endpoints';
import { ApiError } from '../../api/errors';
import { PostDetailPage } from './PostDetailPage';

vi.mock('../../api/endpoints', () => ({
  postsApi: { getById: vi.fn() },
}));

const getById = vi.mocked(postsApi.getById);

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/posts/:id" element={<PostDetailPage />} />
      </Routes>
    </MemoryRouter>
  );
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('PostDetailPage', () => {
  it('fetches the post by URL id and renders it', async () => {
    getById.mockResolvedValue({
      id: 1,
      title: 'Getting Started with TypeScript',
      content: 'TypeScript adds static typing to JavaScript.',
      published: true,
      views: 142,
      createdAt: '2026-11-26T14:38:54.851Z',
      author: { id: 1, username: 'jon' },
    });

    renderAt('/posts/1');

    expect(screen.getByRole('status')).toHaveTextContent('Loading post...');
    expect(
      await screen.findByRole('heading', { name: 'Getting Started with TypeScript' })
    ).toBeInTheDocument();
    expect(screen.getByText('By jon')).toBeInTheDocument();
    expect(screen.getByText('142 views')).toBeInTheDocument();
    expect(getById).toHaveBeenCalledWith('1');
  });

  it('shows "not found" for a 404 without a retry button', async () => {
    getById.mockRejectedValue(new ApiError(404, 'Post not found'));

    renderAt('/posts/99999');

    expect(await screen.findByRole('alert')).toHaveTextContent('Post not found.');
    expect(screen.queryByRole('button', { name: 'Try again' })).not.toBeInTheDocument();
  });

  it('shows a retry button for other errors', async () => {
    getById.mockRejectedValue(new ApiError(500, 'Internal server error'));

    renderAt('/posts/1');

    expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('does not call the API for an invalid id', () => {
    renderAt('/posts/abc');

    expect(screen.getByText('Invalid post id.')).toBeInTheDocument();
    expect(getById).not.toHaveBeenCalled();
  });
});
