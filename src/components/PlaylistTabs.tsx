import { useState, type FormEvent } from 'react'
import { MAX_PLAYLIST_NAME_LENGTH, MAX_PLAYLISTS, validatePlaylistName, type NamedPlaylist } from '../music/library'

interface PlaylistTabsProps {
  playlists: NamedPlaylist[]
  activeId: string
  onSelect: (id: string) => void
  /** Creates an empty playlist and makes it active. */
  onCreate: () => void
  onRename: (id: string, name: string) => void
  onDelete: (id: string) => void
}

type Mode = 'idle' | 'renaming' | 'confirmingDelete'

/** Switch between playlists, and create, rename, or delete them. */
export function PlaylistTabs({ playlists, activeId, onSelect, onCreate, onRename, onDelete }: PlaylistTabsProps) {
  const [mode, setMode] = useState<Mode>('idle')
  const [draftName, setDraftName] = useState('')
  const [error, setError] = useState<string | null>(null)
  const active = playlists.find((playlist) => playlist.id === activeId) ?? playlists[0]

  function startRenaming(name: string) {
    setDraftName(name)
    setError(null)
    setMode('renaming')
  }

  function handleRename(event: FormEvent) {
    event.preventDefault()
    const problem = validatePlaylistName(draftName)
    if (problem) {
      setError(problem)
      return
    }
    onRename(active.id, draftName)
    setMode('idle')
  }

  if (mode === 'renaming') {
    return (
      <form className="playlist-rename" onSubmit={handleRename} noValidate>
        <label className="field">
          <span className="field-label">Playlist name</span>
          <input
            type="text"
            value={draftName}
            maxLength={MAX_PLAYLIST_NAME_LENGTH}
            autoFocus
            onFocus={(event) => event.target.select()}
            aria-invalid={error !== null}
            aria-describedby={error ? 'playlist-name-error' : undefined}
            onChange={(event) => {
              setDraftName(event.target.value)
              setError(null)
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') setMode('idle')
            }}
          />
        </label>
        <button type="button" className="button button-secondary" onClick={() => setMode('idle')}>
          Cancel
        </button>
        <button type="submit" className="button button-primary">
          Save
        </button>
        {error && (
          <p id="playlist-name-error" className="field-error playlist-rename-error" role="alert">
            {error}
          </p>
        )}
      </form>
    )
  }

  if (mode === 'confirmingDelete') {
    const count = active.items.length
    return (
      <div className="playlist-confirm">
        <span className="confirm-text">
          Delete “{active.name}”{count > 0 ? ` and its ${count} ${count === 1 ? 'song' : 'songs'}` : ''}?
        </span>
        <button type="button" className="button button-secondary" onClick={() => setMode('idle')}>
          Cancel
        </button>
        <button
          type="button"
          className="button button-danger"
          onClick={() => {
            onDelete(active.id)
            setMode('idle')
          }}
        >
          Delete
        </button>
      </div>
    )
  }

  return (
    <div className="playlist-tabs">
      <div className="segmented playlist-tab-list" role="group" aria-label="Playlists">
        {playlists.map((playlist) => (
          <button
            key={playlist.id}
            type="button"
            aria-pressed={playlist.id === active.id}
            className={playlist.id === active.id ? 'segment active' : 'segment'}
            onClick={() => onSelect(playlist.id)}
          >
            {playlist.name}
          </button>
        ))}
        {playlists.length < MAX_PLAYLISTS && (
          <button
            type="button"
            className="segment segment-add"
            aria-label="New playlist"
            title={`New playlist (up to ${MAX_PLAYLISTS})`}
            onClick={() => {
              onCreate()
              startRenaming(`Playlist ${playlists.length + 1}`)
            }}
          >
            + New
          </button>
        )}
      </div>
      <div className="playlist-actions">
        <button type="button" className="inline-link button-reset" onClick={() => startRenaming(active.name)}>
          Rename
        </button>
        {playlists.length > 1 && (
          <button type="button" className="inline-link button-reset danger-link" onClick={() => setMode('confirmingDelete')}>
            Delete
          </button>
        )}
      </div>
    </div>
  )
}
