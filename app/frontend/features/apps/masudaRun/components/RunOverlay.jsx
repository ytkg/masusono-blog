export default function RunOverlay({ result }) {
  return (
    <div className="run-sr" role="status">
      {result && (
        <>
          <strong>GAME OVER</strong>
          <span>{result}</span>
        </>
      )}
    </div>
  )
}
