# 体育社交小程序后端 MVP

基于 Express 的简易后端，提供登录、发布动态、查看列表与点赞功能，使用内存存储（重启即清空）。

## 安装与启动命令
- 环境：Node.js 18+
- 安装依赖：`npm install`
- 开发运行：`npm run dev`
- 生产运行：`npm start`
- 端口：默认 `3000`，可通过环境变量 `PORT` 覆盖

## 接口说明
所有返回均为 JSON，错误格式统一为：
```json
{ "error": { "message": "说明", "code": "ERROR_CODE" } }
```

### 1) 登录
- `POST /auth/login`
- 请求体：
```json
{ "userId": "u001" }
```
- 响应示例：
```json
{ "token": "token-u001-xxxxxx", "userId": "u001" }
```

### 2) 发布动态（需登录）
- `POST /posts`
- Header：`Authorization: Bearer <token>`
- 请求体：
```json
{ "content": "今天跑了5公里", "sportType": "running" }
```
- 响应字段：`id, userId, content, sportType, createdAt, likeCount`

### 3) 获取动态列表
- `GET /posts`
- 返回按 `createdAt` 倒序的动态数组，字段同上。

### 4) 点赞（需登录）
- `POST /posts/:id/like`
- 同一用户对同一动态只能点赞一次。
- 返回更新后的动态对象（含最新 `likeCount`）。

## 设计说明
- 鉴权：简易 Bearer Token（登录后生成，内存保存）。
- 数据：内存数组/Map，便于快速启动；生产应替换为数据库。
- 错误处理：统一结构与状态码，未匹配路由返回 404。

