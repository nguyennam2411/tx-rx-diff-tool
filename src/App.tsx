import { Header } from './components/Header';
import { LogInputPanel } from './components/LogInputPanel';
import { StatsFilterBar } from './components/StatsFilterBar';
import { DiffTable } from './components/DiffTable';
import { exportToCsv, exportToMarkdown } from './core/exporter';
import { useLogDiff } from './hooks/useLogDiff';

const SAMPLE_LOG_LEFT = `[2026-12-01 09:10:00.112] index.ts:80 [InnovaSDK] TX: ae0302000001
[2026-12-01 09:10:00.145] index.ts:80 [InnovaSDK] RX: ea3c190017010000130002111d0020a107000000
[2026-12-01 09:10:00.210] index.ts:80 [InnovaSDK] TX: ae0f060000000000
[2026-12-01 09:10:00.254] index.ts:80 [InnovaSDK] RX: ea0f0800010203040506
[2026-12-01 09:10:00.400] BLE state: connected MTU=185
[2026-12-01 09:10:00.415] index.ts:80 [InnovaSDK] TX: ae5c150000020f00030e001d00000000000600000000000101
[2026-12-01 09:10:00.440] index.ts:80 [InnovaSDK] RX: ea411b001702000015000312001d00000000000a
[2026-12-01 09:10:00.452] index.ts:80 [InnovaSDK] RX: 00000007e841019a27e5e5
[2026-12-01 09:10:00.600] index.ts:80 [InnovaSDK] TX: ae1e08000007df0100
[2026-12-01 09:10:00.640] index.ts:80 [InnovaSDK] RX: ea450f001702000007e8410020800301
[2026-12-01 09:10:00.710] index.ts:80 [InnovaSDK] TX: ae6e150000020f00030e001d00000000000600000000000113
[2026-12-01 09:10:00.735] index.ts:80 [InnovaSDK] RX: eaef1800170200001200030f001d000000000007
[2026-12-01 09:10:00.742] index.ts:80 [InnovaSDK] RX: 00000007e8411333
[2026-12-01 09:10:00.800] index.ts:80 [InnovaSDK] TX: ae1e07000007df03
[2026-12-01 09:10:00.835] index.ts:80 [InnovaSDK] RX: ea1f0600170200000000
[2026-12-01 09:10:00.910] index.ts:80 [InnovaSDK] TX: aefc140000020e00030d001d002080030005000000000003
[2026-12-01 09:10:00.940] index.ts:80 [InnovaSDK] RX: ea611b001702000015000312001d00000000000a
[2026-12-01 09:10:00.952] index.ts:80 [InnovaSDK] RX: 00000007e8430201911402
[2026-12-01 09:10:01.010] index.ts:80 [InnovaSDK] TX: ae1e08000007df0902
[2026-12-01 09:10:01.040] index.ts:80 [InnovaSDK] RX: ea5214001702000007e8490201314847
[2026-12-01 09:10:01.051] index.ts:80 [InnovaSDK] RX: 434d3832363333413132
[2026-12-01 09:10:01.063] index.ts:80 [InnovaSDK] RX: 3334353637
[2026-12-01 09:10:01.120] index.ts:80 [InnovaSDK] TX: ae6e150000020f00030e001d00000000000600000000000113
[2026-12-01 09:10:01.145] index.ts:80 [InnovaSDK] RX: eaef1800170200001200030f001d000000000007
[2026-12-01 09:10:01.153] index.ts:80 [InnovaSDK] RX: 00000007e8411333
[2026-12-01 09:10:01.200] index.ts:80 [InnovaSDK] TX: ae1e08000007df0100
[2026-12-01 09:10:01.240] index.ts:80 [InnovaSDK] RX: ea450f001702000007e8410020800301
[2026-12-01 09:10:01.310] index.ts:80 [InnovaSDK] TX: ae6e150000020f00030e001d00000000000600000000000113
[2026-12-01 09:10:01.338] index.ts:80 [InnovaSDK] RX: eaef1800170200001200030f001d000000000007
[2026-12-01 09:10:01.345] index.ts:80 [InnovaSDK] RX: 00000007e8411355
[2026-12-01 09:10:01.400] index.ts:80 [InnovaSDK] TX: ae1e07000007df07
[2026-12-01 09:10:01.450] index.ts:80 [InnovaSDK] RX: ea1f0600170200000000
[2026-12-01 09:10:01.510] index.ts:80 [InnovaSDK] TX: aefc140000020e00030d001d002080030005000000000003
[2026-12-01 09:10:01.545] index.ts:80 [InnovaSDK] RX: ea1f0600170200000000
[2026-12-01 09:10:01.600] index.ts:80 [InnovaSDK] TX: aed60a00000c02010b00e03a5e3a
[2026-12-01 09:10:01.640] index.ts:80 [InnovaSDK] RX: ddef0200c1008f`;

const SAMPLE_LOG_RIGHT = `[2026-12-01 09:11:02.100] index.ts:80 [InnovaSDK] TX: ae0302000001
[2026-12-01 09:11:02.132] index.ts:80 [InnovaSDK] RX: ea9b190017010000130002111d00000040e20000
[2026-12-01 09:11:02.180] index.ts:80 [InnovaSDK] TX: adee01029e
[2026-12-01 09:11:02.195] index.ts:80 [InnovaSDK] RX: ddef0200c1008f
[2026-12-01 09:11:02.200] index.ts:80 [InnovaSDK] TX: ae10060000000000
[2026-12-01 09:11:02.241] index.ts:80 [InnovaSDK] RX: ea100400020401
[2026-12-01 09:11:02.400] index.ts:80 [InnovaSDK] TX: ae5c150000020f00030e001d00000000000600000000000101
[2026-12-01 09:11:02.435] index.ts:80 [InnovaSDK] RX: ea411b001702000015000312001d00000000000a
[2026-12-01 09:11:02.448] index.ts:80 [InnovaSDK] RX: 00000007e841019a27e5e5
[2026-12-01 09:11:02.610] index.ts:80 [InnovaSDK] TX: ae1e08000007df0100
[2026-12-01 09:11:02.652] index.ts:80 [InnovaSDK] RX: ea450f001702000007e8410020800101
[2026-12-01 09:11:02.710] index.ts:80 [InnovaSDK] TX: ae6e150000020f00030e001d00000000000600000000000113
[2026-12-01 09:11:02.735] index.ts:80 [InnovaSDK] RX: eaef1800170200001200030f001d000000000007
[2026-12-01 09:11:02.742] index.ts:80 [InnovaSDK] RX: 00000007e8411333
[2026-12-01 09:11:02.800] index.ts:80 [InnovaSDK] TX: ae1e07000007df03
[2026-12-01 09:11:02.835] index.ts:80 [InnovaSDK] RX: ea1f0600170200000000
[2026-12-01 09:11:02.910] index.ts:80 [InnovaSDK] TX: aefc140000020e00030d001d002080030005000000000003
[2026-12-01 09:11:02.940] index.ts:80 [InnovaSDK] RX: ea1f0600170200000000
[2026-12-01 09:11:03.005] index.ts:80 [InnovaSDK] TX: ae1e08000007df0902
[2026-12-01 09:11:03.035] index.ts:80 [InnovaSDK] RX: ea5214001702000007e8490201314847
[2026-12-01 09:11:03.046] index.ts:80 [InnovaSDK] RX: 434d3832363333413132
[2026-12-01 09:11:03.150] index.ts:80 [InnovaSDK] TX: ae6e150000020f00030e001d00000000000600000000000113
[2026-12-01 09:11:03.175] index.ts:80 [InnovaSDK] RX: eaef1800170200001200030f001d000000000007
[2026-12-01 09:11:03.182] index.ts:80 [InnovaSDK] RX: 00000007e8411333
[2026-12-01 09:11:03.300] index.ts:80 [InnovaSDK] TX: aed60a00000c02010b00e03a5e3a
[2026-12-01 09:11:08.300] index.ts:74 [InnovaSDK] ERROR: Init write error 0 Timeout`;

export function App() {
  const {
    leftLogText,
    setLeftLogText,
    rightLogText,
    setRightLogText,
    leftFileName,
    setLeftFileName,
    rightFileName,
    setRightFileName,
    statusFilter,
    setStatusFilter,
    hideNoData,
    setHideNoData,
    mergedRows,
    filteredRows,
    stats,
    swapLogs,
    clearLogs,
  } = useLogDiff();

  const hasData = Boolean(leftLogText.trim() || rightLogText.trim());

  const handleLoadSample = () => {
    setLeftLogText(SAMPLE_LOG_LEFT);
    setRightLogText(SAMPLE_LOG_RIGHT);
    setLeftFileName('sample-tool-a.log');
    setRightFileName('sample-tool-b.log');
    setStatusFilter('ALL');
    setHideNoData(false);
  };

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setHideNoData(false);
  };

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <Header
        hasData={hasData}
        hasRows={filteredRows.length > 0}
        onLoadSample={handleLoadSample}
        onClearAll={clearLogs}
        onExportMarkdown={() => exportToMarkdown(filteredRows)}
        onExportCsv={() => exportToCsv(filteredRows)}
      />

      <main className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 py-4 sm:px-6">
        <LogInputPanel
          leftLogText={leftLogText}
          rightLogText={rightLogText}
          leftFileName={leftFileName}
          rightFileName={rightFileName}
          leftTxCount={stats.leftTxCount}
          rightTxCount={stats.rightTxCount}
          leftUniqueTxCount={stats.leftUniqueTxCount}
          rightUniqueTxCount={stats.rightUniqueTxCount}
          onLeftLogChange={setLeftLogText}
          onRightLogChange={setRightLogText}
          onLeftFileNameChange={setLeftFileName}
          onRightFileNameChange={setRightFileName}
          onSwapLogs={swapLogs}
        />

        <StatsFilterBar
          stats={stats}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          hideNoData={hideNoData}
          onHideNoDataChange={setHideNoData}
        />

        <DiffTable
          rows={filteredRows}
          totalRowsCount={mergedRows.length}
          hasInput={hasData}
          onResetFilters={handleResetFilters}
          onLoadSample={handleLoadSample}
        />
      </main>
    </div>
  );
}

export default App;
