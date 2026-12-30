const secondsPerCharacter = 0.12
const secondsToCross = 5

// A train's alert, scrolling across the home screen above the circle.
export function AlertStrip ({ text }: { text: string }) {
  if (text === '') return null
  const animationDuration = `${secondsToCross + text.length * secondsPerCharacter}s`
  return (
    <div className="alert-strip" role="status">
      <span key={text} style={{ animationDuration }}>{text}</span>
    </div>
  )
}
