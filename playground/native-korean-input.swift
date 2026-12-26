import AppKit
import Carbon

// Send only the fixed two-set fixture to the isolated Brave test process.
func inputID(_ source: TISInputSource) -> String {
    let property = TISGetInputSourceProperty(source, kTISPropertyInputSourceID)!
    return Unmanaged<CFString>.fromOpaque(property).takeUnretainedValue() as String
}

func checkSession() throws {
    guard let session = CGSessionCopyCurrentDictionary() as? [String: Any],
          session["kCGSSessionOnConsoleKey"] as? Bool == true,
          session["CGSSessionScreenIsLocked"] as? Bool != true else {
        throw NSError(domain: "An unlocked local macOS session is required", code: 7)
    }
    guard CGPreflightPostEventAccess() else {
        throw NSError(domain: "macOS event permission required", code: 1)
    }
}

func enterFixture() throws {
    guard CommandLine.arguments.count == 2, let pid = Int32(CommandLine.arguments[1]),
          let app = NSRunningApplication(processIdentifier: pid),
          app.bundleIdentifier == "com.brave.Browser" else {
        throw NSError(domain: "Expected an isolated Brave process", code: 5)
    }
    let originalApp = NSWorkspace.shared.frontmostApplication
    if originalApp?.processIdentifier != pid {
        app.activate(options: [])
        RunLoop.current.run(until: Date().addingTimeInterval(0.35))
    }
    defer {
        if originalApp?.processIdentifier != pid && NSWorkspace.shared.frontmostApplication?.processIdentifier == pid {
            originalApp?.activate(options: [])
        }
    }
    guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else {
        throw NSError(domain: "Brave fixture does not have foreground focus", code: 6)
    }
    let previous = TISCopyCurrentKeyboardInputSource().takeRetainedValue()
    let identifier = "com.apple.inputmethod.Korean.2SetKorean"
    let filter = [kTISPropertyInputSourceID: identifier] as CFDictionary
    let enabled = TISCreateInputSourceList(filter, false).takeRetainedValue() as! [TISInputSource]
    guard let korean = enabled.first, TISSelectInputSource(korean) == noErr else {
        throw NSError(domain: "Enable the macOS Korean two-set input source", code: 2)
    }
    defer {
        if TISSelectInputSource(previous) != noErr {
            fputs("Could not restore the preceding input source.\n", stderr)
            exit(4)
        }
    }
    Thread.sleep(forTimeInterval: 0.25)
    // g k s r m f Space -> 한글 followed by a commit boundary.
    for code: CGKeyCode in [5, 40, 1, 15, 46, 3, 49] {
        try checkSession()
        guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
              inputID(TISCopyCurrentKeyboardInputSource().takeRetainedValue()) == identifier else {
            throw NSError(domain: "Brave focus or Korean input source changed", code: 3)
        }
        for down in [true, false] {
            let event = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: down)!
            event.flags = []
            event.postToPid(pid)
        }
        Thread.sleep(forTimeInterval: 0.10)
    }
    print(identifier)
}

do {
    try checkSession()
    if CommandLine.arguments.dropFirst().first != "--preflight" {
        try enterFixture()
    }
} catch {
    fputs("\(error)\n", stderr)
    exit(1)
}
