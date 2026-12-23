import { useState, useEffect, useRef } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faPlay,
  faPause,
  faForward,
  faBackward,
  faVolumeUp,
  faVolumeMute,
  faShuffle,
  faRepeat,
} from '@fortawesome/free-solid-svg-icons'

interface Track {
  title: string
  file: string
}

const TRACKS: Track[] = [
  { title: 'Bogan Hustler', file: './themesong.mp3' },
  { title: 'Shadows in the Scrub', file: './Shadows in the Scrub.mp3' },
  { title: "Hustler's Last Run", file: './Hustlers Last Run.mp3' },
  { title: "Junkie's Jig", file: './Junkies Jig.mp3' },
  { title: 'Phantom Love', file: './Phantom Love.mp3' },
  { title: 'Dust of the Damned', file: './Dust of the Damned.mp3' },
  { title: 'Grave of the Outcast', file: './Grave of the Outcast.mp3' },
  { title: 'Wraith of the Wastes', file: './Wraith of the Wastes.mp3' },
]

function saved(key: string) {
  try {
    return localStorage.getItem('boganHustler' + key)
  } catch {
    return null
  }
}
function remember(key: string, value: string) {
  try {
    localStorage.setItem(key, value)
  } catch {
    return
  }
}

export const AudioPlayer = () => {
  const [player] = useState(() => new Audio())
  const audioRef = useRef(player)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTrackIndex, setCurrentTrackIndex] = useState(() => {
    const i = Number(saved('CurrentTrack'))
    return Number.isInteger(i) && TRACKS[i] ? i : 0
  })
  const [volume, setVolume] = useState(() => {
    const v = Number(saved('Volume') ?? 1)
    return v >= 0 && v <= 1 ? v : 1
  })
  const [isMuted, setIsMuted] = useState(() => saved('Muted') === 'true')
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [playbackMode, setPlaybackMode] = useState<
    'normal' | 'shuffle' | 'repeat'
  >(() => {
    const mode = saved('PlaybackMode')
    return mode === 'repeat' || mode === 'shuffle' ? mode : 'normal'
  })

  useEffect(() => {
    const audio = audioRef.current
    const base =
      window.location.hostname === 'loftwah.github.io'
        ? '/bogan_hustler/'
        : ['localhost', '127.0.0.1'].includes(window.location.hostname)
          ? '/'
          : './'
    const track = TRACKS[currentTrackIndex].file
    const resume = saved('Bookmark')?.split('|')
    const seconds = Number(resume?.[1])
    let ready = false
    let last = -1
    function restore() {
      if (ready || !Number.isFinite(audio.duration) || audio.duration <= 0)
        return
      ready = true
      if (
        resume?.[0] === track &&
        seconds > 0 &&
        seconds < audio.duration - 1
      ) {
        audio.currentTime = seconds
        setCurrentTime(seconds)
      }
    }
    function bookmark() {
      if (!ready) return
      const position = audio.ended ? 0 : Math.floor(audio.currentTime)
      if (!Number.isFinite(position) || last === position) return
      last = position
      remember('boganHustlerBookmark', track + '|' + position)
    }
    audio.addEventListener('loadedmetadata', restore)
    audio.addEventListener('seeked', bookmark)
    audio.addEventListener('pause', bookmark)
    window.addEventListener('pagehide', bookmark)
    audio.src = base + track.replace('./', '')
    remember('boganHustlerCurrentTrack', String(currentTrackIndex))
    return () => {
      bookmark()
      window.removeEventListener('pagehide', bookmark)
      audio.removeEventListener('loadedmetadata', restore)
      audio.removeEventListener('seeked', bookmark)
      audio.removeEventListener('pause', bookmark)
      audio.pause()
    }
  }, [currentTrackIndex])

  useEffect(() => {
    if (!isPlaying) return
    let current = true
    audioRef.current.play().catch(error => {
      if (current) console.error('Audio playback failed:', error)
      if (current) setIsPlaying(false)
    })
    return () => {
      current = false
    }
  }, [currentTrackIndex, isPlaying])

  useEffect(() => {
    remember('boganHustlerMuted', String(isMuted))
    audioRef.current.volume = isMuted ? 0 : volume
    remember('boganHustlerVolume', String(volume))
  }, [volume, isMuted])

  // Save playback mode to localStorage whenever it changes
  useEffect(() => {
    remember('boganHustlerPlaybackMode', playbackMode)
    // Update loop property when playback mode changes
    audioRef.current.loop = playbackMode === 'repeat'
  }, [playbackMode])

  useEffect(() => {
    const audio = audioRef.current
    const timeUpdateHandler = () => {
      setCurrentTime(audioRef.current.currentTime)
      setDuration(audioRef.current.duration)
    }

    audio.addEventListener('timeupdate', timeUpdateHandler)
    audio.addEventListener('loadedmetadata', timeUpdateHandler)

    return () => {
      audio.removeEventListener('timeupdate', timeUpdateHandler)
      audio.removeEventListener('loadedmetadata', timeUpdateHandler)
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    const handleTrackEnd = () => {
      // For repeat mode, we rely on the audio element's loop property
      // which is set in the loadAudio function
      if (playbackMode === 'repeat') {
        return
      }

      if (playbackMode === 'shuffle') {
        let nextIndex
        if (TRACKS.length > 1) {
          do {
            nextIndex = Math.floor(Math.random() * TRACKS.length)
          } while (nextIndex === currentTrackIndex)
        } else {
          nextIndex = 0
        }

        setCurrentTrackIndex(nextIndex)
      } else {
        // Normal mode - play next track in sequence
        setCurrentTrackIndex(prev => (prev + 1) % TRACKS.length)
      }
    }

    audio.addEventListener('ended', handleTrackEnd)

    return () => {
      audio.removeEventListener('ended', handleTrackEnd)
    }
  }, [currentTrackIndex, playbackMode])

  const togglePlay = () => {
    if (isPlaying) {
      audioRef.current.pause()
      setIsPlaying(false)
    } else {
      setIsPlaying(true)
    }
    remember('boganHustlerAudioPlaying', String(!isPlaying))
  }

  const nextTrack = () => {
    if (playbackMode === 'shuffle') {
      // Get random track that's not the current one
      let nextIndex
      if (TRACKS.length > 1) {
        do {
          nextIndex = Math.floor(Math.random() * TRACKS.length)
        } while (nextIndex === currentTrackIndex)
      } else {
        nextIndex = 0
      }
      setCurrentTrackIndex(nextIndex)
    } else {
      setCurrentTrackIndex(prev => (prev + 1) % TRACKS.length)
    }
  }

  const previousTrack = () => {
    if (playbackMode === 'shuffle') {
      // Get random track that's not the current one
      let prevIndex
      if (TRACKS.length > 1) {
        do {
          prevIndex = Math.floor(Math.random() * TRACKS.length)
        } while (prevIndex === currentTrackIndex)
      } else {
        prevIndex = 0
      }
      setCurrentTrackIndex(prevIndex)
    } else {
      setCurrentTrackIndex(prev => (prev - 1 + TRACKS.length) % TRACKS.length)
    }
  }

  const toggleMute = () => {
    setIsMuted(!isMuted)
  }

  const toggleShuffle = () => {
    const newMode = playbackMode === 'shuffle' ? 'normal' : 'shuffle'
    setPlaybackMode(newMode)
  }

  const toggleRepeat = () => {
    const newMode = playbackMode === 'repeat' ? 'normal' : 'repeat'
    setPlaybackMode(newMode)
  }

  const formatTime = (time: number) => {
    if (!time) return '0:00'
    const minutes = Math.floor(time / 60)
    const seconds = Math.floor(time % 60)
    return `${minutes}:${seconds.toString().padStart(2, '0')}`
  }

  const trackLength = Number.isFinite(duration) && duration > 0 ? duration : 0
  return (
    <div className="flex flex-col gap-2 bg-surface/50 rounded-lg p-2 text-sm w-full xs:w-auto">
      <p className="text-xs text-center truncate px-1">
        {TRACKS[currentTrackIndex].title}
      </p>

      <div className="flex flex-col md:flex-row items-center justify-center md:justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            onClick={previousTrack}
            className="btn btn-ghost btn-sm xs:btn-xs"
            aria-label="Previous track"
          >
            <FontAwesomeIcon icon={faBackward} />
          </button>

          <button
            onClick={togglePlay}
            className="btn btn-primary btn-sm xs:btn-xs"
            aria-label={isPlaying ? 'Pause' : 'Play'}
          >
            <FontAwesomeIcon icon={isPlaying ? faPause : faPlay} />
          </button>

          <button
            onClick={nextTrack}
            className="btn btn-ghost btn-sm xs:btn-xs"
            aria-label="Next track"
          >
            <FontAwesomeIcon icon={faForward} />
          </button>
        </div>

        <div className="flex-1 min-w-0 w-full px-2">
          <div className="flex items-center gap-1 text-xs text-text/70">
            <span className="w-8 text-right text-[10px]">
              {formatTime(currentTime)}
            </span>
            <input
              aria-label="Track position"
              aria-valuetext={formatTime(currentTime)}
              className="flex-1 cursor-pointer"
              type="range"
              min={0}
              max={trackLength}
              step={1}
              value={Math.min(trackLength, Math.round(currentTime))}
              disabled={!trackLength}
              onChange={e => {
                const value = Number(e.target.value)
                audioRef.current.currentTime = value
                setCurrentTime(value)
              }}
            />
            <span className="w-8 text-left text-[10px]">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 mt-1 xs:mt-0">
          <button
            onClick={toggleShuffle}
            className={`btn btn-ghost btn-sm xs:btn-xs ${playbackMode === 'shuffle' ? 'text-primary' : ''}`}
            aria-label={
              playbackMode === 'shuffle' ? 'Shuffle On' : 'Shuffle Off'
            }
            title={playbackMode === 'shuffle' ? 'Shuffle On' : 'Shuffle Off'}
          >
            <FontAwesomeIcon icon={faShuffle} />
          </button>

          <button
            onClick={toggleRepeat}
            className={`btn btn-ghost btn-sm xs:btn-xs ${playbackMode === 'repeat' ? 'text-primary' : ''}`}
            aria-label={playbackMode === 'repeat' ? 'Repeat On' : 'Repeat Off'}
            title={playbackMode === 'repeat' ? 'Repeat On' : 'Repeat Off'}
          >
            <FontAwesomeIcon icon={faRepeat} />
          </button>

          <button
            onClick={toggleMute}
            className="btn btn-ghost btn-sm xs:btn-xs"
            aria-label={isMuted ? 'Unmute' : 'Mute'}
            title={isMuted ? 'Unmute' : 'Mute'}
          >
            <FontAwesomeIcon icon={isMuted ? faVolumeMute : faVolumeUp} />
          </button>

          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={volume}
            onChange={e => setVolume(Number(e.target.value))}
            className="w-16"
            aria-label="Volume control"
          />
        </div>
      </div>
    </div>
  )
}
