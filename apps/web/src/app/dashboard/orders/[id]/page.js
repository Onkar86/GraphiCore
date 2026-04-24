'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import api from '@/lib/api';
import useAuthStore from '@/store/authStore';
import styles from './order-detail.module.css';

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const { user, accessToken, isLoading } = useAuthStore();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!isLoading && !user) router.push('/login');
  }, [user, isLoading, router]);

  const fetchOrder = async () => {
    try {
      const { data } = await api.get(`/orders/${id}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      setOrder(data.data.order);
      setMessages(data.data.order.messages || []);
    } catch (e) {
      console.error(e);
      router.push('/dashboard/buyer/orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (accessToken) {
      fetchOrder();
      // Optional: Polling every 10 seconds for new messages
      const interval = setInterval(fetchOrder, 10000);
      return () => clearInterval(interval);
    }
  }, [accessToken, id]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);

    try {
      const { data } = await api.post(
        `/orders/${id}/message`,
        { text },
        { headers: { Authorization: `Bearer ${accessToken}` } }
      );
      setMessages((prev) => [...prev, data.data.message]);
      setText('');
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to send message');
    } finally {
      setSending(false);
    }
  };

  if (loading || !order || !user) {
    return <div className="page-loader"><div className="spinner" style={{width:'3rem',height:'3rem'}} /></div>;
  }

  const roleInOrder = order.buyer._id === user.id ? 'buyer' : 'designer';
  const otherParty  = roleInOrder === 'buyer' ? order.designer : order.buyer;

  return (
    <div className="section">
      <div className="container">
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
          <button 
            className="btn btn-outline btn-sm" 
            onClick={() => router.push(`/dashboard/${roleInOrder}/orders`)}
          >
            ← Back to Orders
          </button>
          <h1 style={{ margin: 0, fontSize: '1.5rem' }}>Order #{order._id.slice(-8).toUpperCase()}</h1>
          <span className={`badge badge-primary`}>{order.status.replace('_', ' ')}</span>
        </div>

        <div className={styles.layout}>
          
          {/* Main Chat Interface */}
          <div className={styles.chatSection}>
            <div className={styles.chatHeader}>
              <h2 className={styles.chatTitle}>
                Conversation with {otherParty.name} <span>({roleInOrder === 'buyer' ? 'Designer' : 'Buyer'})</span>
              </h2>
            </div>
            
            <div className={styles.messageView}>
              {messages.length === 0 ? (
                <div className={styles.emptyChat}>
                  <p style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>💬</p>
                  <p>Send a message to start the conversation.</p>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.sender?._id === user.id;
                  return (
                    <div key={msg._id} className={`${styles.messageRow} ${isMe ? styles.myMessage : styles.theirMessage}`}>
                      {!isMe && (
                        <div className={styles.avatar}>
                          {msg.sender?.avatar 
                            ? <Image src={msg.sender.avatar} alt="" fill unoptimized style={{objectFit:'cover'}}/>
                            : msg.sender?.name?.[0]?.toUpperCase()}
                        </div>
                      )}
                      
                      <div className={styles.msgContent}>
                        <div className={styles.msgMeta}>
                          <span>{msg.sender?.name || 'User'}</span>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <div className={styles.bubble}>
                          {msg.text}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className={styles.chatInputArea}>
              <form className={styles.chatForm} onSubmit={handleSendMessage}>
                <input 
                  type="text" 
                  className="form-input" 
                  placeholder="Type your message..." 
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  disabled={sending}
                  required
                />
                <button type="submit" className="btn btn-primary" disabled={sending || !text.trim()}>
                  {sending ? '...' : 'Send'}
                </button>
              </form>
            </div>
          </div>

          {/* Right Side: Order Info */}
          <div className={styles.infoSection}>
            <div className={styles.infoCard}>
              <h3>Order Details</h3>
              <div className={styles.detailRow}>
                <span>Product</span>
                <span>{order.product?.title}</span>
              </div>
              <div className={styles.detailRow}>
                <span>Format</span>
                <span style={{ textTransform: 'capitalize' }}>{order.product?.type}</span>
              </div>
              <div className={styles.detailRow}>
                <span>Amount</span>
                <span>₹{(order.amount / 100).toFixed(0)}</span>
              </div>
              <div className={styles.detailRow}>
                <span>Date</span>
                <span>{new Date(order.createdAt).toLocaleDateString('en-IN')}</span>
              </div>
              {order.deadline && (
                <div className={styles.detailRow}>
                  <span>Deadline</span>
                  <span>{new Date(order.deadline).toLocaleDateString('en-IN')}</span>
                </div>
              )}
            </div>
            
            {order.requirementNote && (
              <div className={styles.infoCard}>
                <h3>Initial Requirements</h3>
                <p style={{ fontSize: '0.9rem', color: 'var(--color-text-muted)', whiteSpace: 'pre-wrap' }}>
                  {order.requirementNote}
                </p>
              </div>
            )}
          </div>

        </div>
      </div>
    </div>
  );
}
