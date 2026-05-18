interface Props {
  systemPrompt: string
  userMessage: string
  temperature: number
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
  onTemperatureChange: (v: number) => void
}

export default function SharedInputs({
  systemPrompt,
  userMessage,
  temperature,
  onSystemPromptChange,
  onUserMessageChange,
  onTemperatureChange,
}: Props) {
  return (
    <div className="space-y-3">
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">System Prompt</label>
        <textarea
          value={systemPrompt}
          onChange={e => onSystemPromptChange(e.target.value)}
          rows={4}
          placeholder="You are a helpful assistant..."
          className="w-full resize-y rounded-md bg-gray-900 border border-gray-700 text-gray-100 placeholder-gray-600 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div>
        <label className="block text-xs font-medium text-gray-400 mb-1">User Message</label>
        <textarea
          value={userMessage}
          onChange={e => onUserMessageChange(e.target.value)}
          rows={3}
          placeholder="Enter your prompt..."
          className="w-full resize-y rounded-md bg-gray-900 border border-gray-700 text-gray-100 placeholder-gray-600 px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div className="flex items-center gap-3">
        <label className="text-xs font-medium text-gray-400 shrink-0">Temperature</label>
        <input
          type="range"
          min={0}
          max={1}
          step={0.1}
          value={temperature}
          onChange={e => onTemperatureChange(parseFloat(e.target.value))}
          className="flex-1 accent-blue-500"
          aria-label="Temperature"
        />
        <span className="text-xs text-gray-400 w-6 text-right tabular-nums">
          {temperature.toFixed(1)}
        </span>
      </div>
    </div>
  )
}
