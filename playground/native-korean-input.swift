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
    guard CommandLine.arguments.count == 3, let pid = Int32(CommandLine.arguments[1]),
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
    let appElement = AXUIElementCreateApplication(pid)
    func focusedAttribute(_ attribute: String) -> String? {
        var focused: CFTypeRef?
        guard AXUIElementCopyAttributeValue(appElement, kAXFocusedUIElementAttribute as CFString, &focused) == .success,
              let focused else { return nil }
        var value: CFTypeRef?
        AXUIElementCopyAttributeValue(focused as! AXUIElement, attribute as CFString, &value)
        return value as? String
    }
    let deadline = Date().addingTimeInterval(3)
    while focusedAttribute("AXRole") != "AXTextArea" || focusedAttribute("AXTitle") != "Tufte document" {
        guard Date() < deadline else {
            throw NSError(domain: "Expected the Tufte document to have native focus", code: 8)
        }
        RunLoop.current.run(until: Date().addingTimeInterval(0.1))
    }
    // Let activation and per-window input-source changes settle before selecting Korean.
    RunLoop.current.run(until: Date().addingTimeInterval(0.35))
    guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid,
          focusedAttribute("AXTitle") == "Tufte document" else {
        throw NSError(domain: "Editor lost focus before selecting Korean", code: 8)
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
    // TIS changes arrive on the main run loop. Sleeping can leave a stale source ID.
    RunLoop.current.run(until: Date().addingTimeInterval(0.5))
    // g k s r m f Space -> 한글 followed by a commit boundary.
    var keys: [CGKeyCode] = [5, 40, 1, 15, 46, 3]
    if CommandLine.arguments[2] == "shortcut" { keys.append(7) } // Command-Shift-X
    keys.append(49)
    for code in keys {
        if code == 49 && CommandLine.arguments[2] == "blocks" {
            // Hold the marked text until the browser has attempted both operations.
            var input = pollfd(fd: STDIN_FILENO, events: Int16(POLLIN), revents: 0)
            guard poll(&input, 1, 15000) > 0, readLine() == "commit",
                  focusedAttribute("AXTitle") == "Tufte document" else {
                throw NSError(domain: "Block probe interrupted before commit", code: 9)
            }
        }
        try checkSession()
        // Also drain pending notifications after the blocking stdin read in blocks mode.
        RunLoop.current.run(until: Date().addingTimeInterval(0.01))
        guard NSWorkspace.shared.frontmostApplication?.processIdentifier == pid else {
            throw NSError(domain: "Brave lost foreground before key \(code)", code: 6)
        }
        guard focusedAttribute("AXRole") == "AXTextArea",
              focusedAttribute("AXTitle") == "Tufte document" else {
            throw NSError(domain: "Editor lost focus before key \(code)", code: 8)
        }
        let current = inputID(TISCopyCurrentKeyboardInputSource().takeRetainedValue())
        guard current == identifier else {
            throw NSError(domain: "Input source changed to \(current) before key \(code)", code: 3)
        }
        for down in [true, false] {
            let event = CGEvent(keyboardEventSource: nil, virtualKey: code, keyDown: down)!
            event.flags = code == 7 ? [.maskCommand, .maskShift] : []
            event.postToPid(pid)
        }
        RunLoop.current.run(until: Date().addingTimeInterval(0.10))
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
