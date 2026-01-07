// 简易自测脚本：顺序调用登录、发帖、列表、点赞、重复点赞、未登录发帖
const base = process.env.BASE_URL || 'http://localhost:3000';
const userId = process.env.DEMO_USER || 'u-demo';
const content = process.env.DEMO_CONTENT || '今天跑了5公里';
const sportType = process.env.DEMO_SPORT || 'running';

const log = (title, data) => {
  console.log(`\n=== ${title} ===`);
  console.dir(data, { depth: 6, colors: true });
};

const request = async (path, opts = {}) => {
  const res = await fetch(`${base}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(opts.headers || {}),
    },
  });
  const text = await res.text();
  try {
    return { status: res.status, body: JSON.parse(text) };
  } catch {
    return { status: res.status, body: text };
  }
};

const main = async () => {
  log('配置', { base, userId, content, sportType });

  const login = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
  log('登录', login);
  if (!login.body?.token) {
    console.error('登录失败，终止。');
    process.exit(1);
  }
  const token = login.body.token;

  const post = await request('/posts', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ content, sportType }),
  });
  log('发布动态', post);
  const postId = post.body?.id;

  const list = await request('/posts');
  log('获取列表', list);

  if (postId) {
    const likeOnce = await request(`/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    log('点赞一次', likeOnce);

    const likeTwice = await request(`/posts/${postId}/like`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    log('重复点赞', likeTwice);
  } else {
    console.warn('未拿到 postId，跳过点赞测试。');
  }

  const noAuth = await request('/posts', {
    method: 'POST',
    body: JSON.stringify({ content: 'unauth test', sportType: 'run' }),
  });
  log('未登录发帖', noAuth);
};

main().catch((err) => {
  console.error('demo 执行发生异常:', err);
  process.exit(1);
});

