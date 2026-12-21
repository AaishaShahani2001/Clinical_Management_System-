function write(level, message, meta) {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    message,
  }

  if (meta && typeof meta === 'object') {
    entry.meta = meta
  }

  const line = JSON.stringify(entry)

  if (level === 'error') {
    console.error(line)
    return
  }

  console.log(line)
}

const logger = {
  info(message, meta) {
    write('info', message, meta)
  },
  warn(message, meta) {
    write('warn', message, meta)
  },
  error(message, meta) {
    write('error', message, meta)
  },
}

export default logger
