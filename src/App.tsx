function App() {
  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <header className="border-b border-gray-800 px-6 py-4">
        <h1 className="text-xl font-semibold text-white">PromptLab</h1>
      </header>

      <div className="flex h-[calc(100vh-57px)]">
        <main className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="h-32 rounded-lg border border-gray-800 bg-gray-900" />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="h-64 rounded-lg border border-gray-800 bg-gray-900" />
            <div className="h-64 rounded-lg border border-gray-800 bg-gray-900" />
          </div>
        </main>

        <aside className="w-80 border-l border-gray-800 bg-gray-900/50 overflow-y-auto p-4">
          <h2 className="text-sm font-medium text-gray-400 mb-4">History</h2>
        </aside>
      </div>
    </div>
  )
}

export default App
