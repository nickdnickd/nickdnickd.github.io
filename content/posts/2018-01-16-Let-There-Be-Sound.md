---
title: "Let There Be Sound"
date: 2018-01-16
description: "And Light"
layout: sound
draft: false
---

## Penny Fourier Thoughts?
When I look at a typical audio recording (can you tell me much about
[this](https://i.stack.imgur.com/x3mF3.jpg) image?) I just see chaos,
and the same goes for a radio signal. But sometimes, on certain music players,
the display is equipped with an EQ (equalizer). This contains a binned up view of different
_frequencies_. Say you hear a large bass boom in the track, when that happens
the lower ends of the EQ light up. If the EQ is adjustable you can even feel and
hear the difference as you turn the knob. If these bins give us such a clear
picture, could we enhance our understanding by creating smaller and smaller bins
on the EQ? What if the bins were infinitely small? That is for what a French
mathematician and aid to Napoleon, [Joseph
Fourier](https://en.wikipedia.org/wiki/Joseph_Fourier), laid the mathematical bedrock. He proposed that one can completely break down
a (periodic) function into component sine waves, each with their own frequency.
After some revisions from future mathematicians we are left with the Fourier
Transform, granting our minds the intuition our ears and eyes had all
along.

Still, there is a long way to go from this different interpretation of a signal
to creating something amazing. So let's start with the simplest wave to the ears
and eyes, the sine wave. Below we have a plot of a sine wave and its
corresponding Fourier Transform. FFT below means Fast Fourier Transform, it was an
algorithm later developed to accelerate the DFT (Discrete Fourier Transform).
What you will see and hear in various forms is an "A" note.

{{< python-example "Plot the A note and its spectrum" >}}
```python
import matplotlib.pyplot as plt
import numpy as np
# import winsound # if you are on windows

two_pi = 2 * np.pi
phase = np.pi/2
frequency = 440 # "A" note in Hz
duration_ms = 50 # milliseconds
duration_s = duration_ms/1000.0
sample_rate = 44.1 * 1000  # Hz or samples/second
fig_size = (14,6)

# Beeeeep
# winsound.Beep(frequency, duration_ms) # Beep(frequency in hz, duration in ms)

def createCosineAudioSignal(freq, duration_s, sample_rate):
    two_pi = 2 * np.pi
    x_samples = range(int(duration_s*sample_rate))
    x_time = [(float(x_sample) / float(sample_rate)) for x_sample in x_samples]
    cosine_signal = np.cos([two_pi * freq * time_el + phase for time_el in x_time])
    return (cosine_signal, x_samples, x_time)

def computeFourierTransformOfSignal(signal_amplitudes, x_samples, sample_rate_hz):
    fft_signal = np.fft.fft(signal_amplitudes)
    fft_freq = np.fft.fftfreq(len(x_samples), d=(1/sample_rate_hz))
    return(fft_signal, fft_freq)

x_samples = range(int(duration_s*sample_rate))
x_time = [(float(x_sample) / float(sample_rate)) for x_sample in x_samples]
(y_0, x_samples, x_time) = createCosineAudioSignal(frequency, duration_s, sample_rate)

plt.figure(figsize=fig_size)
plt.plot(x_time, y_0)
plt.title('A-note in time and frequency')
plt.xlabel('Time (seconds)')
plt.ylabel('Magnitude')
plt.show()

sp = np.fft.fft(y_0)
freq = np.fft.fftfreq(len(x_samples), d=(1/sample_rate))
plt.figure(figsize=fig_size)
plt.plot(freq[:int(len(freq)/2)], abs(sp[:int(len(freq)/2)]))
plt.xlabel("Frequency (Hz)")
plt.ylabel("Magnitude")
plt.xlim(xmax=2*frequency, xmin = 0)
plt.show()
```
{{< /python-example >}}

![png](/audio_0_1_0.png)

![png](/audio_0_1_1.png)

Feel free to adjust the frequency, amplitude and duration to kick the tires. As
you can see the peak is right at 440 Hz. Try changing the frequency to 445 Hz. Now the note falls between bins, so you'll see its energy spread into neighboring bins. Also, you can rest assured about negative frequencies
(not shown here). If the original signal is real (and the sine wave is real...
whew) there should be a symmetrical graph about 0 Hz. Think of it like turning a wheel in a different direction (more info
[here](https://en.wikipedia.org/wiki/Negative_frequency)).

At this point it is safe to say that we can design an algorithm to bin the
frequencies up and infer the signal from an input sine wave. Essentially
wherever there is more energy in the frequency plot is where we most likely to
find the frequency of our original wave. Our machine can listen to a perfect
beep and tell us what note it is. Great. Now, what if we recorded a guitar
plucking an A note? What if a truck is going by in the background of that
recording? How does our methodology hold up when we start approaching the
looming real world? Can we generate audio that sounds like the real world? I
hope to seek the answers to some of these questions in later posts.

{{< python-example "Find the closest note" >}}
```python
min_freq = 16.35
max_freq = 32.70

note_to_freq = {
    "C" : 16.35,
    "Cshp_Dflt" : 17.32,
    "D" : 18.35,
    "Dshp_Eflt" : 19.45,
    "E" : 20.60,
    "F" : 21.83,
    "Fshp_Gflt" : 23.12,
    "G" : 24.50,
    "Gshp_Aflt" : 25.96,
    "A" : 27.50,
    "Ashp_Bflt" : 29.14,
    "B" : 30.87
    # "C1" : 32.70
}

freq_to_note = {val:key for key, val in note_to_freq.items()}
base_freq_arr = [val for key, val in note_to_freq.items()]
freq_arr = [val*(2**mult) for mult in range(7) for key, val in note_to_freq.items()]

def getHighestEnergyFreq(amp_list, freq_list, verbosity=0):
    # We only care about positive frequencies which are the first half
    amp_freq_list = zip(abs(amp_list[:int(len(freq_list)/2)]), freq_list[:int(len(freq_list)/2)])

    # Get max freq
    max_amp_freq = (0,0)
    for amp_freq in amp_freq_list:
        if amp_freq[0] > max_amp_freq[0]:
            max_amp_freq = amp_freq

    if verbosity > 0:
        print("Frequency with most amplitude: " + str(max_amp_freq[1]))

    return max_amp_freq[1]

def getBaseFreqFromSignalFreq(starting_frequency, base_freq_arr, verbosity=0):
    """reduce the frequency to base frequency"""
    target_base_freq = starting_frequency
    while target_base_freq > base_freq_arr[len(base_freq_arr) - 1]:
        target_base_freq = target_base_freq / 2

    if verbosity > 0:
        print("Base Frequency: " + str(target_base_freq))

    return target_base_freq

def takeClosest(myList, myNumber):
    from bisect import bisect_left

    pos = bisect_left(myList, myNumber)
    if pos == 0:
        return myList[0]
    if pos == len(myList):
        return myList[-1]
    before = myList[pos - 1]
    after = myList[pos]
    if after - myNumber < myNumber - before:
        return after
    else:
        return before

sp_highest_freq = getHighestEnergyFreq(sp, freq, verbosity=1)
closest_freq = takeClosest(base_freq_arr, getBaseFreqFromSignalFreq(sp_highest_freq, base_freq_arr, verbosity=1))
print("Closest Note Frequency to Base Freq: " + str(closest_freq))
print("Determined Note: " + freq_to_note[closest_freq])
```

```text
Frequency with most amplitude: 440.0
Base Frequency: 27.5
Closest Note Frequency to Base Freq: 27.5
Determined Note: A
```
{{< /python-example >}}

Now, I was kind of stuck back there. We can very clearly see in the Frequency
plot where the peak frequency is. How can we programmatically look at that and
say "A"? One easy way that came to mind is to select the frequency with the
maximum amplitude. This works for now, as seen above. When the picture looks
that clear we could have done things such as count the y = 0 axis crossings of
the signal over time, but take a look below and you'll see that time-domain
(signals where the independent variable is time) visual guessing of the
frequency will not work out in high noise situations.

{{< python-example "Add noise and check the SNR" >}}
```python
def addAwgNoiseToSignal(signal, snr_dB, seed=42):
    """Scale a sample of white Gaussian noise to the requested SNR."""
    signal_power = np.mean(signal**2)
    noise_power = signal_power / 10**(snr_dB / 10)
    noise = np.random.default_rng(seed).standard_normal(signal.shape)
    noise *= np.sqrt(noise_power / np.mean(noise**2))
    return signal + noise

y_1 = addAwgNoiseToSignal(y_0, -15)
measured_snr = 10 * np.log10(np.mean(y_0**2) / np.mean((y_1 - y_0)**2))
print(f"SNR: {measured_snr:.1f} dB")

plt.figure(figsize=fig_size)
plt.plot(x_time, y_1)
plt.title('A-note in time')
plt.xlabel('Time (seconds)')
plt.ylabel('Magnitude')
plt.show()
```

```text
SNR: -15.0 dB
```
{{< /python-example >}}

![The 440 Hz note buried in white noise at −15 dB SNR](/audio_0_5_0.png)

We took the same signal and just garbagized it. How much garbage did we add?

The [signal-to-noise ratio](https://www.mathworks.com/help/signal/ref/snr.html) (SNR) compares the power of our signal to the power of the noise. In decibels, that's `10 × log10(signal power / noise power)`. For these samples we get the power by squaring each sample and taking the average.

At **−15 dB**, the noise has about **31.6 times the power** of our A note. That's about 5.6 times its root mean square (RMS) amplitude. Do you think we'll be able to see the signal using a Fourier transform?

{{< python-example "Find the note in the noise" >}}
```python
(F_y_1, freq) = computeFourierTransformOfSignal(y_1, x_samples, sample_rate)

Fy1_highest_freq = getHighestEnergyFreq(F_y_1, freq, verbosity=1)
closest_freq = takeClosest(base_freq_arr, getBaseFreqFromSignalFreq(Fy1_highest_freq, base_freq_arr, verbosity=1))
print("Closest Frequency to Base Freq: " + str(closest_freq))
print("Determined Note: " + freq_to_note[closest_freq])

plt.figure(figsize=fig_size)
plt.plot(freq[:int(len(freq)/2)], abs(F_y_1[:int(len(freq)/2)]))
plt.title('A-note in Frequency with a ton of noise')
plt.xlabel("Frequency (Hz)")
plt.ylabel("Magnitude")
plt.xlim(xmax=2*frequency, xmin = 0)
plt.show()
```

```text
Frequency with most amplitude: 440.0
Base Frequency: 27.5
Closest Frequency to Base Freq: 27.5
Determined Note: A
```
{{< /python-example >}}

![The spectrum of the same noisy signal peaks at 440 Hz](/audio_0_7_1.png)

How could this be? We fit exactly 22 cycles of our 440 Hz note into 50 milliseconds. So on the positive side of the frequency plot, all of the note's energy lands in one bin. White noise, on the other hand, spreads its energy across the spectrum on average. In this recording, the tallest peak is still at 440 Hz. Change the noise or shorten the recording and we might not be so lucky.

Noise isn't always white and sometimes noise can look a lot like our signal of interest.

## What's left in the band?

Try [the robin recording above](#lab). Select **Frequency band**, play the loop and switch between **Keep band** and **Remove band**. What else did you take out with the bird?

Now listen to **Keep band** again. What do you hear in between the calls? The robin stopped singing, but we’re still listening to everything between 2,000 and 3,400 Hz.

What if, instead of keeping that whole band open, we followed the note as it changed? Select **Trace calls** and draw along one of those bright little curves. Lift between notes. Or try **Trace all five** to see where I drew mine.

Switch between **Original**, **Traced calls** and **Remainder**. If you can still hear the robin in the remainder, what did you miss?
