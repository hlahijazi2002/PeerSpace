import { useState } from "react";
import {
  BadgeCheck,
  Heart,
  MessageCircle,
  Repeat2,
  X,
  Send,
} from "lucide-react";
import moment from "moment";
import DOMPurify from "dompurify";
import { useNavigate } from "react-router-dom";
import { useSelector } from "react-redux";
import api from "../api/axios";
import { useAuth } from "@clerk/react";
import toast from "react-hot-toast";
import ReportButton from "./ReportButton";

const Post = ({ post }) => {
  const { getToken } = useAuth();
  const currentUser = useSelector((state) => state.user.value);
  const navigate = useNavigate();

  const [likes, setLikes] = useState(
    Array.isArray(post.likes_count) ? post.likes_count : [],
  );
  const [commentsCount, setCommentsCount] = useState(post.comments_count ?? 0);
  const [repostsCount, setRepostsCount] = useState(post.reposts_count ?? 0);
  const [isReposted, setIsReposted] = useState(post.is_reposted_by_me ?? false);
  const [reposting, setReposting] = useState(false);

  const [comments, setComments] = useState([]);
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [loadingComments, setLoadingComments] = useState(false);
  const [sendingComment, setSendingComment] = useState(false);

  const [content, setContent] = useState(post.content || "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const [deleted, setDeleted] = useState(false);
  const isOwner = post.user?._id === currentUser?._id;

  const authHeaders = async () => ({
    headers: { Authorization: `Bearer ${await getToken()}` },
  });

  const handleSaveEdit = async () => {
    try {
      const { data } = await api.post(
        "/api/post/edit",
        { postId: post._id, content: draft },
        await authHeaders(),
      );
      if (!data.success) throw new Error(data.message);
      setContent(data.content);
      setEditing(false);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this post? This cannot be undone.")) return;
    try {
      const { data } = await api.delete(
        `/api/post/${post._id}`,
        await authHeaders(),
      );
      if (!data.success) throw new Error(data.message);
      setDeleted(true);
      toast.success(data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  // Repost Post
  const handleRepost = async (e) => {
    e.stopPropagation();

    if (reposting) return;

    setReposting(true);

    try {
      const endpoint = isReposted
        ? "/api/post/repost/undo"
        : "/api/post/repost";

      const { data } = await api.post(
        endpoint,
        { postId: post._id },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        setIsReposted(!isReposted);
        setRepostsCount((prev) => Math.max(0, prev + (isReposted ? -1 : 1)));
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setReposting(false);
    }
  };

  // Like Post
  const handleLike = async (e) => {
    e.stopPropagation();

    try {
      const { data } = await api.post(
        "/api/post/like",
        { postId: post._id },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        setLikes((prev) =>
          data.isLiked
            ? [...prev, currentUser._id]
            : prev.filter((id) => id !== currentUser._id),
        );
        toast.success(data.message);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    }
  };

  // Get Comments
  const fetchComments = async () => {
    setLoadingComments(true);

    try {
      const { data } = await api.get(`/api/post/comments/${post._id}`, {
        headers: {
          Authorization: `Bearer ${await getToken()}`,
        },
      });

      if (data.success) {
        setComments(data.comments);
        setCommentsCount(data.comments.length);
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setLoadingComments(false);
    }
  };

  const openComments = (e) => {
    e.stopPropagation();
    setShowComments(true);
    fetchComments();
  };

  // Add Comment
  const handleAddComment = async (e) => {
    e.preventDefault();

    if (!commentText.trim()) return;

    setSendingComment(true);

    try {
      const { data } = await api.post(
        "/api/post/comment/add",
        {
          postId: post._id,
          content: commentText.trim(),
        },
        {
          headers: {
            Authorization: `Bearer ${await getToken()}`,
          },
        },
      );

      if (data.success) {
        setComments((prev) => [...prev, data.comment]);
        setCommentsCount((prev) => prev + 1);
        setCommentText("");
        toast.success("Comment added successfully");
      } else {
        toast.error(data.message);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || error.message);
    } finally {
      setSendingComment(false);
    }
  };

  const postWithHashtags = content
    ? content.replace(/(#\w+)/g, '<span class="text-indigo-600">$&</span>')
    : "";

  const cleanHTML = DOMPurify.sanitize(postWithHashtags);

  if (deleted) return null;

  return (
    <>
      <div
        onClick={() => navigate(`/profile/${post.user?._id}`)}
        className="bg-white rounded-xl shadow p-4 space-y-4 w-full max-w-2xl cursor-pointer"
      >
        {/* Repost Attribution */}
        {post.is_repost && post.reposted_by && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Repeat2 className="w-4 h-4" />

            <span>
              <strong className="text-gray-700">
                {post.reposted_by.full_name}
              </strong>{" "}
              أعاد النشر
            </span>

            <span className="text-xs">
              · {moment(post.reposted_at).fromNow()}
            </span>
          </div>
        )}

        {/* Post User */}
        <div className="flex items-center gap-2">
          <img
            src={post.user?.profile_picture}
            className="w-10 h-10 rounded-full shadow"
            alt=""
          />

          <div>
            <div className="flex items-center space-x-1">
              <span>{post.user?.full_name}</span>
              {post.user?.isVerified && <BadgeCheck className="text-gold" />}
            </div>

            <div className="text-green-500 text-sm">
              {post.user?.username} * {moment(post.createdAt).fromNow()}
            </div>
          </div>

          {isOwner && !editing && (
            <div className="ml-auto flex gap-3 text-sm">
              <button
                onClick={() => {
                  setDraft(content);
                  setEditing(true);
                }}
                className="text-indigo-600"
              >
                Edit
              </button>
              <button onClick={handleDelete} className="text-red-600">
                Delete
              </button>
            </div>
          )}
        </div>

        {/* Post Content */}
        {editing && (
          <div className="space-y-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              maxLength={5000}
              rows={4}
              className="w-full rounded-md border border-gray-300 p-2 text-sm"
            />
            <div className="flex justify-end gap-3 text-sm">
              <button
                onClick={() => setEditing(false)}
                className="text-gray-500"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveEdit}
                className="text-indigo-600 font-medium"
              >
                Save
              </button>
            </div>
          </div>
        )}
        {content && !editing && (
          <div
            className="text-gray-800 text-sm whitespace-pre-line"
            dangerouslySetInnerHTML={{ __html: cleanHTML }}
          />
        )}

        {/* Post Images */}
        <div className="grid grid-cols-2 gap-2">
          {Array.isArray(post.image_urls) &&
            post.image_urls.map((img, index) => (
              <img
                src={img}
                key={index}
                alt=""
                className={`w-full h-48 object-cover rounded-lg ${
                  post.image_urls.length === 1 ? "col-span-2 h-auto" : ""
                }`}
              />
            ))}
        </div>

        {/* Post Actions */}
        <div className="flex items-center gap-4 text-gray-600 text-sm pt-2 border-t border-gray-300">
          {/* Like */}
          <div className="flex items-center gap-1">
            <Heart
              className={`w-4 h-4 cursor-pointer ${
                likes.includes(currentUser?._id)
                  ? "text-red-500 fill-red-500"
                  : ""
              }`}
              onClick={handleLike}
            />
            <span>{likes.length}</span>
          </div>

          {/* Comments */}
          <button
            onClick={openComments}
            className="flex items-center gap-1 hover:text-indigo-600"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{commentsCount}</span>
          </button>

          {/* Repost */}
          <button
            onClick={handleRepost}
            disabled={reposting}
            title={isReposted ? "Undo repost" : "Repost"}
            aria-label={isReposted ? "Undo repost" : "Repost"}
            className={`flex items-center gap-1 transition ${
              isReposted ? "text-green-600" : "hover:text-green-600"
            } disabled:opacity-50`}
          >
            <Repeat2 className="w-4 h-4" />
            <span>{repostsCount}</span>
          </button>

          {post.user?._id !== currentUser?._id && (
            <span className="ml-auto">
              <ReportButton type="post" id={post._id} />
            </span>
          )}
        </div>
      </div>

      {/* Comments Modal */}
      {showComments && (
        <div
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
          onClick={() => setShowComments(false)}
        >
          <div
            className="bg-white w-full max-w-lg rounded-xl shadow-xl flex flex-col max-h-[80vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between p-4 border-b">
              <h3 className="font-semibold text-lg">
                Comments ({commentsCount})
              </h3>

              <button onClick={() => setShowComments(false)}>
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {loadingComments ? (
                <p className="text-center text-gray-500">Loading comments...</p>
              ) : comments.length === 0 ? (
                <p className="text-center text-gray-500 py-8">
                  No comments yet. Be the first to comment!
                </p>
              ) : (
                comments.map((comment) => (
                  <div key={comment._id} className="flex gap-3">
                    <img
                      src={comment.user?.profile_picture}
                      alt=""
                      className="w-9 h-9 rounded-full object-cover"
                    />

                    <div className="bg-gray-100 rounded-xl px-3 py-2 flex-1">
                      <p className="font-semibold text-sm">
                        {comment.user?.full_name}
                      </p>

                      <p className="text-sm text-gray-700 break-words">
                        {comment.content}
                      </p>

                      <p className="text-xs text-gray-400 mt-1">
                        {moment(comment.createdAt).fromNow()}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleAddComment}
              className="p-4 border-t flex items-center gap-2"
            >
              <input
                type="text"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 border rounded-full px-4 py-2 text-sm outline-none focus:border-indigo-500"
              />

              <button
                type="submit"
                disabled={sendingComment || !commentText.trim()}
                className="bg-indigo-600 text-white p-2 rounded-full disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default Post;
