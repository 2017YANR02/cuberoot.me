# JSON-lines adapter to the official Ruby-only engine; orchestration lives in TS.
# One process/repository serves the whole run. Cache bytes are opaque to TS.
require 'json'
gem 'github-linguist', ARGV.fetch(0)
require 'rugged'
require 'linguist'

# Linguist 9.7 uses the first two fields for byte totals. Keep physical
# lines alongside them so unchanged files need no extra Git reads.
class HistoryRepository < Linguist::Repository
  def initialize(repo, *args)
    @git = repo
    super
  end

  def lines
    totals = Hash.new(0)
    cache.each_value { |language, _, count| totals[language] += count }
    totals
  end

  private

  def update_file_map(blob, file_map, key)
    super
    # Read the full blob, since LazyBlob can truncate large files.
    file_map[key] << Rugged::Blob.lookup(@git, blob.oid).loc if file_map.key?(key)
  end
end

$stdout.sync = true
repo = Rugged::Repository.new(ARGV.fetch(1))
STDIN.each_line do |line|
  request = JSON.parse(line)
  analysis = if request['previousSha']
    HistoryRepository.incremental(repo, request.fetch('sha'), request['previousSha'], request.fetch('cache'))
  else
    HistoryRepository.new(repo, request.fetch('sha'))
  end
  puts JSON.generate('languages' => analysis.languages, 'lines' => analysis.lines, 'cache' => analysis.cache)
  GC.start
end
