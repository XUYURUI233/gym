import express from 'express';
import { nanoid } from 'nanoid';

// 简单的内存存储
const tokens = new Map(); // token => userId
const posts = []; // { id, userId, content, sportType, createdAt, likeUserIds:Set }

class AppError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const app = express();
app.use(express.json());

const requireAuth = (req, res, next) => {
  const authHeader = req.headers.authorization || '';
  const [scheme, token] = authHeader.split(' ');
  if (!token || scheme?.toLowerCase() !== 'bearer') {
    return next(new AppError(401, '未登录或 token 无效', 'UNAUTHORIZED'));
  }
  const userId = tokens.get(token);
  if (!userId) {
    return next(new AppError(401, '未登录或 token 无效', 'UNAUTHORIZED'));
  }
  req.userId = userId;
  req.token = token;
  next();
};

const buildPostResponse = (post) => ({
  id: post.id,
  userId: post.userId,
  content: post.content,
  sportType: post.sportType,
  createdAt: post.createdAt,
  likeCount: post.likeUserIds.size,
});

app.post('/auth/login', (req, res, next) => {
  try {
    const { userId } = req.body || {};
    if (!userId || typeof userId !== 'string' || !userId.trim()) {
      throw new AppError(400, 'userId 必填', 'INVALID_USER_ID');
    }
    const normalizedUserId = userId.trim();
    const token = `token-${normalizedUserId}-${nanoid(6)}`;
    tokens.set(token, normalizedUserId);
    res.json({ token, userId: normalizedUserId });
  } catch (err) {
    next(err);
  }
});

app.post('/posts', requireAuth, (req, res, next) => {
  try {
    const { content, sportType } = req.body || {};
    if (!content || typeof content !== 'string' || !content.trim()) {
      throw new AppError(400, 'content 不能为空', 'INVALID_CONTENT');
    }
    if (!sportType || typeof sportType !== 'string' || !sportType.trim()) {
      throw new AppError(400, 'sportType 不能为空', 'INVALID_SPORT_TYPE');
    }
    const post = {
      id: nanoid(10),
      userId: req.userId,
      content: content.trim(),
      sportType: sportType.trim(),
      createdAt: new Date().toISOString(),
      likeUserIds: new Set(),
    };
    posts.push(post);
    res.status(201).json(buildPostResponse(post));
  } catch (err) {
    next(err);
  }
});

app.get('/posts', (req, res, next) => {
  try {
    const sorted = [...posts].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
    );
    res.json(sorted.map(buildPostResponse));
  } catch (err) {
    next(err);
  }
});

app.post('/posts/:id/like', requireAuth, (req, res, next) => {
  try {
    const post = posts.find((p) => p.id === req.params.id);
    if (!post) {
      throw new AppError(404, '动态不存在', 'POST_NOT_FOUND');
    }
    if (post.likeUserIds.has(req.userId)) {
      throw new AppError(400, '同一用户只能点赞一次', 'ALREADY_LIKED');
    }
    post.likeUserIds.add(req.userId);
    res.json(buildPostResponse(post));
  } catch (err) {
    next(err);
  }
});

app.use((req, res, next) => {
  next(new AppError(404, '接口不存在', 'NOT_FOUND'));
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  const code = err.code || 'INTERNAL_ERROR';
  if (status >= 500) {
    console.error(err);
  }
  res
    .status(status)
    .json({ error: { message: err.message || '服务器错误', code } });
});

export default app;

