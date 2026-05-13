interface Props {
  systemPrompt: string
  userMessage: string
  onSystemPromptChange: (v: string) => void
  onUserMessageChange: (v: string) => void
}

export default function SharedInputs({
  systemPrompt,
  userMessage,
  onSystemPromptChange,
  onUserMessageChange,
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
    </div>
  )
}
