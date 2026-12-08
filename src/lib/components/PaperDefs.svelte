<!--
	Shared SVG paint for anything made of cut paper: a faint fibre texture lit
	from the top left, and the thin shadow a paper layer casts on the one below.
	Reference it with filter="url(#cut)".
-->
<svg width="0" height="0" class="absolute" aria-hidden="true">
	<defs>
		<filter id="cut" filterUnits="userSpaceOnUse" x="-80" y="-80" width="400" height="420">
			<feTurbulence type="fractalNoise" baseFrequency="0.75" numOctaves="3" seed="11" result="fibre" />
			<feDiffuseLighting in="fibre" surfaceScale="1.100" diffuseConstant="1.080" lighting-color="#fffaf2" result="lit">
				<feDistantLight azimuth="225" elevation="60" />
			</feDiffuseLighting>
			<feComposite in="lit" in2="SourceGraphic" operator="in" result="texture" />
			<feBlend in="SourceGraphic" in2="texture" mode="multiply" result="paper" />
			<feDropShadow in="paper" dx="0.500" dy="1.300" stdDeviation="0.700" flood-color="#000" flood-opacity="0.320" />
		</filter>
	</defs>
</svg>
