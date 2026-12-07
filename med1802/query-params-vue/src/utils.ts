function isEmptyValue(value: unknown) {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (typeof value === 'number' && Number.isNaN(value)) ||
    (Array.isArray(value) && value.length === 0)
  )
}

function normalizeParams(params: Record<string, unknown>) {
  return Object.keys(params).reduce(
    (acc, key) => {
      if (!isEmptyValue(params[key])) {
        acc[key] = params[key]
      }
      return acc
    },
    {} as Record<string, unknown>,
  )
}

export { normalizeParams }
