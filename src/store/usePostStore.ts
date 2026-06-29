/**
 * CJP App — Post Store (Zustand)
 *
 * Manages the feed of posts, including CRUD, likes, and comments.
 */

import { create } from 'zustand';
import type { Post, Comment } from '../shared/types';

interface PostState {
  posts: Post[];
  isLoading: boolean;
  error: string | null;
}

interface PostActions {
  setPosts: (posts: Post[]) => void;
  addPost: (post: Post) => void;
  updatePost: (postId: string, updates: Partial<Post>) => void;
  deletePost: (postId: string) => void;
  toggleLike: (postId: string, userId: string) => void;
  addComment: (postId: string, comment: Comment) => void;
}

type PostStore = PostState & PostActions;

export const usePostStore = create<PostStore>((set) => ({
  posts: [],
  isLoading: false,
  error: null,

  setPosts: (posts) => set({ posts, isLoading: false, error: null }),

  addPost: (post) =>
    set((state) => ({ posts: [post, ...state.posts] })),

  updatePost: (postId, updates) =>
    set((state) => ({
      posts: state.posts.map((p) =>
        p.id === postId ? { ...p, ...updates } : p,
      ),
    })),

  deletePost: (postId) =>
    set((state) => ({
      posts: state.posts.filter((p) => p.id !== postId),
    })),

  toggleLike: (postId, userId) =>
    set((state) => ({
      posts: state.posts.map((p) => {
        if (p.id !== postId) return p;
        const alreadyLiked = p.likes.includes(userId);
        return {
          ...p,
          likes: alreadyLiked
            ? p.likes.filter((id) => id !== userId)
            : [...p.likes, userId],
        };
      }),
    })),

  addComment: (postId, comment) =>
    set((state) => ({
      posts: state.posts.map((p) =>
        p.id === postId ? { ...p, comments: [...p.comments, comment] } : p,
      ),
    })),
}));

export default usePostStore;
