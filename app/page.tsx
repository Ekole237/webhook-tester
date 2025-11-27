'use client'

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Copy, Trash2, RefreshCw, Clock, Globe, LogOut } from 'lucide-react';
import { SignInForm } from '@/components/auth/SignInForm';
import { SignUpForm } from '@/components/auth/SignUpForm';

interface Location {
  origin: string
}

function generateId() {
  return Math.random().toString(36).substring(2, 15);
}

function AuthPage() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
      <div className="flex gap-8">
        <SignInForm />
        <SignUpForm />
      </div>
    </div>
  );
}

export default function WebhookTester() {
  const [webhookId, setWebhookId] = useState('');
  const [requests, setRequests] = useState([]);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [copied, setCopied] = useState(false);
  const [currentLocation, setCurrentlocation] = useState<Location | undefined>()
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const res = await fetch('/api/auth/me');
        if (res.ok) {
          const data = await res.json();
          setUser(data.user);
        }
      } finally {
        setLoading(false);
      }
    };
    checkAuth();
  }, []);


  const loadRequests = async (id: string) => {
    try {
      const response = await fetch(`/api/webhook/${id}`);
      if (response.ok) {
        const data = await response.json();
        setRequests(data.requests || []);
      } else {
        console.error('Error fetching requests:', response.statusText);
      }
    } catch (error) {
      console.error('Error loading requests:', error);
    }
  };

  const webhookUrl = useMemo(() => {
    if (currentLocation && webhookId) {
      // Concatenate the URL safely using the state values
      return `${currentLocation.origin}/api/webhook/${webhookId}`;
    }
    return ''; // Return an empty string until the window is defined and ID is set
  }, [currentLocation, webhookId]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setCurrentlocation(window.location)
    }
  }, [])

  useEffect(() => {
    if (!user) return;
    const id = user.userId + '-' + generateId();
    setWebhookId(id);

    loadRequests(id);

    const interval = setInterval(() => {
      loadRequests(id);
    }, 2000);

    return () => clearInterval(interval);
  }, [user]);


  const copyToClipboard = useCallback(() => {
    navigator.clipboard.writeText(webhookUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [webhookUrl]);

  const clearRequests = async () => {
    try {
      const response = await fetch(`/api/webhook/${webhookId}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setRequests([]);
        setSelectedRequest(null);
      } else {
        console.error('Error clearing requests:', response.statusText);
      }
    } catch (error) {
      console.error('Error clearing requests:', error);
    }
  };

  const generateNewUrl = () => {
    if (!user) return;
    const newId = user.userId + '-' + generateId();
    setWebhookId(newId);
    setRequests([]);
    setSelectedRequest(null);
  };

  const testWebhook = async () => {
    const newRequestPayload = {
      event: 'test.webhook',
      data: {
        message: 'Hello from client-side test!',
        timestamp: Date.now()
      }
    };

    try {
      const response = await fetch(`/api/webhook/${webhookId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Test-Header': 'TestValue'
        },
        body: JSON.stringify(newRequestPayload),
      });

      if (response.ok) {
        console.log('Test webhook sent successfully');
        // No need to manually add to requests, polling will pick it up
      } else {
        console.error('Error sending test webhook:', response.statusText);
      }
    } catch (error) {
      console.error('Error sending test webhook:', error);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString() + '.' + date.getMilliseconds();
  };

  const getMethodColor = (method: "GET" | "POST" | "PUT" | "DELETE" | "PATCH") => {
    const colors = {
      GET: 'bg-blue-500',
      POST: 'bg-green-500',
      PUT: 'bg-yellow-500',
      DELETE: 'bg-red-500',
      PATCH: 'bg-purple-500'
    };
    return colors[method] || 'bg-gray-500';
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <p className="text-white">Loading...</p>
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Globe className="w-10 h-10 text-purple-400" />
            <h1 className="text-4xl font-bold text-white">Webhook Tester</h1>
          </div>
          <p className="text-gray-300">Testez et déboguez vos webhooks en temps réel</p>
        </div>

        <div className="absolute top-4 right-4">
          <button
            onClick={handleLogout}
            className="px-4 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg transition flex items-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>

        {/* URL Section */}
        <div className="bg-white/10 backdrop-blur-lg rounded-lg p-6 mb-6 border border-white/20">
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Votre URL unique de webhook
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={webhookUrl}
              readOnly
              className="flex-1 bg-slate-800 text-white px-4 py-3 rounded-lg font-mono text-sm border border-slate-700"
            />
            <button
              onClick={copyToClipboard}
              className="px-4 py-3 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition flex items-center gap-2"
            >
              <Copy className="w-4 h-4" />
              {copied ? 'Copié!' : 'Copier'}
            </button>
            <button
              onClick={generateNewUrl}
              className="px-4 py-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
              title="Générer nouvelle URL"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
          <div className="mt-4 flex gap-2">
            <button
              onClick={testWebhook}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg transition text-sm"
            >
              🧪 Envoyer une requête test
            </button>
            <button
              onClick={clearRequests}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition text-sm flex items-center gap-2"
            >
              <Trash2 className="w-4 h-4" />
              Effacer tout
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Requests List */}
          <div className="bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 overflow-hidden">
            <div className="bg-slate-800/50 px-6 py-4 border-b border-white/10">
              <h2 className="text-xl font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Requêtes reçues ({requests.length})
              </h2>
            </div>
            <div className="overflow-y-auto max-h-[600px]">
              {requests.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Globe className="w-16 h-16 mx-auto mb-4 opacity-50" />
                  <p>Aucune requête reçue</p>
                  <p className="text-sm mt-2">Envoyez une requête HTTP à l'URL ci-dessus</p>
                </div>
              ) : (
                <div className="divide-y divide-white/10">
                  {[...requests].reverse().map((req) => (
                    <div
                      key={req.id}
                      onClick={() => setSelectedRequest(req)}
                      className={`p-4 cursor-pointer hover:bg-white/5 transition ${selectedRequest?.id === req.id ? 'bg-white/10' : ''
                        }`}
                    >
                      <div className="flex items-center gap-3 mb-2">
                        <span className={`${getMethodColor(req.method)} text-white px-3 py-1 rounded text-xs font-bold`}>
                          {req.method}
                        </span>
                        <span className="text-gray-400 text-sm font-mono">
                          {formatTimestamp(req.timestamp)}
                        </span>
                      </div>
                      <div className="text-sm text-gray-300 font-mono truncate">
                        {req.ip} • {Object.keys(req.headers).length} headers
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Request Details */}
          <div className="bg-white/10 backdrop-blur-lg rounded-lg border border-white/20 overflow-hidden">
            <div className="bg-slate-800/50 px-6 py-4 border-b border-white/10">
              <h2 className="text-xl font-semibold text-white">Détails de la requête</h2>
            </div>
            <div className="overflow-y-auto max-h-[600px] p-6">
              {!selectedRequest ? (
                <div className="text-center text-gray-400 py-16">
                  <p>Sélectionnez une requête pour voir les détails</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Headers */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Headers</h3>
                    <div className="bg-slate-900/50 rounded-lg p-4 font-mono text-sm">
                      {Object.entries(selectedRequest.headers).map(([key, value]) => (
                        <div key={key} className="mb-2">
                          <span className="text-purple-400">{key}:</span>{' '}
                          <span className="text-gray-300">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Query Parameters */}
                  {Object.keys(selectedRequest.query || {}).length > 0 && (
                    <div>
                      <h3 className="text-lg font-semibold text-white mb-3">Query Params</h3>
                      <div className="bg-slate-900/50 rounded-lg p-4 font-mono text-sm">
                        {Object.entries(selectedRequest.query).map(([key, value]) => (
                          <div key={key} className="mb-2">
                            <span className="text-green-400">{key}:</span>{' '}
                            <span className="text-gray-300">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Body */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Body</h3>
                    <div className="bg-slate-900/50 rounded-lg p-4 font-mono text-sm text-gray-300 overflow-x-auto">
                      <pre>{JSON.stringify(selectedRequest.body, null, 2)}</pre>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div>
                    <h3 className="text-lg font-semibold text-white mb-3">Metadata</h3>
                    <div className="bg-slate-900/50 rounded-lg p-4 text-sm space-y-2">
                      <div>
                        <span className="text-gray-400">IP Address:</span>{' '}
                        <span className="text-white">{selectedRequest.ip}</span>
                      </div>
                      <div>
                        <span className="text-gray-400">Timestamp:</span>{' '}
                        <span className="text-white">{new Date(selectedRequest.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-8 bg-white/10 backdrop-blur-lg rounded-lg p-6 border border-white/20">
          <h3 className="text-lg font-semibold text-white mb-3">💡 Comment l'utiliser</h3>
          <div className="text-gray-300 space-y-2 text-sm">
            <p>1. Copiez l'URL unique générée ci-dessus</p>
            <p>2. Configurez votre service pour envoyer des webhooks vers cette URL</p>
            <p>3. Testez avec curl : <code className="bg-slate-800 px-2 py-1 rounded">curl -X POST {webhookUrl} -d '{"{}"}'</code></p>
            <p>4. Visualisez les requêtes en temps réel dans l'interface</p>
          </div>
        </div>
      </div>
    </div>
  );
}
