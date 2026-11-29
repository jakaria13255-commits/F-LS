import React, { useState } from 'react';
import {
  CheckCircle2,
  DownloadCloud,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  LogOut,
  Plus,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { User } from 'firebase/auth';
import { SheetConnection } from '../types/fireSafety';
import { GoogleSignInButton } from './GoogleSignInButton';

interface SheetsSyncPanelProps {
  user: User | null;
  needsAuth: boolean;
  isLoggingIn: boolean;
  isSyncing: boolean;
  connection: SheetConnection | null;
  equipmentCount: number;
  onLogin: () => void;
  onLogout: () => void;
  onCreateNewSheet: () => void;
  onConnectExistingSheet: (sheetUrlOrId: string, preferredTab?: string) => void;
  onInspectSheetTabs: (sheetUrlOrId: string) => Promise<{
    spreadsheetId: string;
    title: string;
    url: string;
    tabs: string[];
  } | null>;
  onPullFromSheet: () => void;
  onSyncNow: () => void;
  onToggleAutoSync: (enabled: boolean) => void;
  onDisconnectSheet: () => void;
}

export const SheetsSyncPanel: React.FC<SheetsSyncPanelProps> = ({
  user,
  needsAuth,
  isLoggingIn,
  isSyncing,
  connection,
  equipmentCount,
  onLogin,
  onLogout,
  onCreateNewSheet,
  onConnectExistingSheet,
  onInspectSheetTabs,
  onPullFromSheet,
  onSyncNow,
  onToggleAutoSync,
  onDisconnectSheet,
}) => {
  const [sheetInput, setSheetInput] = useState('');
  const [inspectedMeta, setInspectedMeta] = useState<{
    spreadsheetId: string;
    title: string;
    url: string;
    tabs: string[];
  } | null>(null);
  const [selectedImportTab, setSelectedImportTab] = useState('');
  const [inspecting, setInspecting] = useState(false);

  const handleInspect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sheetInput.trim()) return;
    setInspecting(true);
    try {
      const meta = await onInspectSheetTabs(sheetInput);
      if (meta) {
        setInspectedMeta(meta);
        setSelectedImportTab(
          meta.tabs.includes('Equipment Registry')
            ? 'Equipment Registry'
            : meta.tabs[0] || ''
        );
      }
    } finally {
      setInspecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Account Authentication Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Google Sheets Workspace Integration
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Authenticate with Google to create or link your Dekko Readywears Ltd
              spreadsheet and synchronize floor-wise fire equipment records automatically.
            </p>
          </div>

          {needsAuth || !user ? (
            <GoogleSignInButton
              onClick={onLogin}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Connecting...' : 'Sign in with Google'}
            />
          ) : (
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-sm font-medium text-slate-900">
                  {user.displayName || 'Authorized Google User'}
                </div>
                <div className="text-xs text-slate-500">{user.email}</div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Connected Spreadsheet Controls OR Setup Options */}
      {!needsAuth && user && connection && (
        <div className="rounded-xl border border-slate-200 bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected to Google Sheets
                </div>
                <h3 className="mt-0.5 font-display text-base font-semibold text-slate-900">
                  {connection.spreadsheetTitle}
                </h3>
                <p className="mt-1 font-mono text-xs text-slate-500">
                  ID: {connection.spreadsheetId} · Tabs: {connection.registryTabName},{' '}
                  {connection.summaryTabName}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <a
                href={connection.spreadsheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                Open in Google Sheets
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={onDisconnectSheet}
                className="inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
              >
                <Unlink className="h-3.5 w-3.5" />
                Disconnect
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-500">
                Synchronization Mode
              </div>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div>
                  <div className="text-sm font-medium text-slate-900">
                    Automatic Save on Equipment Changes
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    Updates &ldquo;{connection.registryTabName}&rdquo; and &ldquo;
                    {connection.summaryTabName}&rdquo; whenever records change
                    (with confirmation).
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAutoSync(!connection.autoSyncEnabled)}
                  className={`whitespace-nowrap shrink-0 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                    connection.autoSyncEnabled
                      ? 'bg-slate-900 text-white hover:bg-slate-800'
                      : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {connection.autoSyncEnabled ? 'Auto-Sync On' : 'Auto-Sync Off'}
                </button>
              </div>
              <div className="text-xs text-slate-500">
                Last synchronized:{' '}
                <span className="font-mono text-slate-700">
                  {connection.lastSyncedAt
                    ? new Date(connection.lastSyncedAt).toLocaleString()
                    : 'Pending initial sync'}
                </span>
              </div>
            </div>

            <div className="space-y-3">
              <div className="text-xs font-medium text-slate-500">
                Manual Synchronization Actions
              </div>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onSyncNow}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`}
                  />
                  {isSyncing
                    ? 'Syncing...'
                    : `Push ${equipmentCount} Units to Sheet`}
                </button>
                <button
                  type="button"
                  onClick={onPullFromSheet}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  <DownloadCloud className="h-4 w-4" />
                  Load Data from Sheet
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Both &ldquo;{connection.registryTabName}&rdquo; and &ldquo;
                {connection.summaryTabName}&rdquo; tabs are maintained
                automatically in your Google Sheet.
              </p>
            </div>
          </div>
        </div>
      )}

      {!needsAuth && user && !connection && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Option 1: Create Dedicated Dekko Google Sheet */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6">
            <div>
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-900">
                <Plus className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
                Create New Dekko Fire Registry Sheet
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Automatically provisions a formatted Google Spreadsheet titled{' '}
                <span className="font-medium text-slate-900">
                  Dekko Readywears Ltd — Fire Equipment Registry
                </span>{' '}
                with dedicated <span className="font-mono text-xs">Equipment Registry</span>{' '}
                and <span className="font-mono text-xs">Floor Summary</span> tabs.
              </p>
            </div>
            <div className="mt-6">
              <button
                type="button"
                onClick={onCreateNewSheet}
                disabled={isSyncing}
                className="inline-flex items-center gap-2 whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                {isSyncing
                  ? 'Creating Spreadsheet...'
                  : `Create & Sync ${equipmentCount} Records`}
              </button>
            </div>
          </div>

          {/* Option 2: Connect Existing Google Sheet */}
          <div className="rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-900">
              <Link2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-base font-semibold text-slate-900">
              Connect Existing Google Sheet
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Paste any Google Sheets URL or Spreadsheet ID to inspect its tabs
              and bind it to Dekko Readywears Ltd.
            </p>

            <form onSubmit={handleInspect} className="mt-4 space-y-3">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={sheetInput}
                  onChange={(e) => setSheetInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={inspecting || !sheetInput.trim()}
                  className="whitespace-nowrap shrink-0 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-50"
                >
                  {inspecting ? 'Checking...' : 'Inspect'}
                </button>
              </div>
            </form>

            {inspectedMeta && (
              <div className="mt-4 space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs font-medium text-slate-900">
                  Found: {inspectedMeta.title}
                </div>
                <div>
                  <label className="block text-xs text-slate-600">
                    Select Tab to Bind
                  </label>
                  <select
                    value={selectedImportTab}
                    onChange={(e) => setSelectedImportTab(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                  >
                    {inspectedMeta.tabs.map((tab) => (
                      <option key={tab} value={tab}>
                        {tab}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onConnectExistingSheet(
                      inspectedMeta.spreadsheetId,
                      selectedImportTab
                    )
                  }
                  className="whitespace-nowrap shrink-0 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800"
                >
                  Connect &amp; Sync Spreadsheet
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
