export interface User {
  id: number;
  username: string;
  email: string;
  role: 'ADMIN' | 'USER' | string;
}

export interface Author {
  id: number;
  username: string;
  email?: string;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  summary?: string | null;
  published?: boolean;
  views?: number;
  authorId?: number;
  author?: Author;
  createdAt?: string;
  updatedAt?: string;
}

export interface PostList {
  data: Post[];
  meta: {
    total: number;
    page: number;
    totalPages: number;
  };
}

export interface LoginResponse {
  user: User;
  accessToken: string;
}
